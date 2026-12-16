from datetime import datetime
from typing import Optional, List, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, or_, delete
from sqlalchemy.orm import selectinload
from fastapi import HTTPException, status

from app.catalogue.models import Catalogue, CatalogueCategory, catalogue_themes
from app.catalogue.schemas import CatalogueCreate, CatalogueUpdate, CatalogueCategoryCreate
from app.catalogue.enums import CatalogueStatus
from app.core.pagination import paginate_query, PaginatedParams


class CatalogueService:
    """
    Catalogue Service Layer
    ======================
    Handles all business logic for Catalogue entities.
    """

    @staticmethod
    async def get_catalogues(
        db: AsyncSession,
        params: PaginatedParams,
        category_id: Optional[int] = None,
        is_featured: Optional[bool] = None,
        status_filter: Optional[CatalogueStatus] = None,
    ) -> Dict[str, Any]:
        """
        Retrieve catalogues with pagination, filtering, and search.
        """
        # 1. Base query with relationships
        stmt = select(Catalogue).options(
            selectinload(Catalogue.category),
            selectinload(Catalogue.themes)
        )

        # 2. Filtering
        filters = []
        if category_id:
            filters.append(Catalogue.category_id == category_id)
        if is_featured is not None:
            filters.append(Catalogue.is_featured == is_featured)
        if status_filter:
            filters.append(Catalogue.status == status_filter)
        
        if filters:
            stmt = stmt.where(and_(*filters))

        # 3. Paginate and Search (Title and Description)
        search_fields = ["title", "description"]
        
        result = await paginate_query(
            db=db,
            query=stmt,
            model=Catalogue,
            params=params,
            search_fields=search_fields
        )

        return result

    @staticmethod
    async def get_catalogue_by_id(db: AsyncSession, catalogue_id: int) -> Optional[Catalogue]:
        """Fetch a single catalogue by ID with relationships."""
        stmt = select(Catalogue).options(
            selectinload(Catalogue.category),
            selectinload(Catalogue.themes)
        ).where(Catalogue.id == catalogue_id)
        
        result = await db.execute(stmt)
        return result.scalar_one_or_none()

    @staticmethod
    async def get_catalogue_by_slug(db: AsyncSession, slug: str) -> Optional[Catalogue]:
        """Fetch a single catalogue by slug."""
        stmt = select(Catalogue).options(
            selectinload(Catalogue.category),
            selectinload(Catalogue.themes)
        ).where(Catalogue.slug == slug)
        
        result = await db.execute(stmt)
        return result.scalar_one_or_none()

    @staticmethod
    async def _require_category(db: AsyncSession, category_id: Optional[int]) -> None:
        """A missing category would otherwise surface as a foreign-key 500."""
        if category_id is None:
            return
        found = await db.execute(select(CatalogueCategory.id).where(CatalogueCategory.id == category_id))
        if found.scalar_one_or_none() is None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Catalogue category {category_id} not found.")

    @staticmethod
    async def _themes_or_404(db: AsyncSession, theme_ids: List[int]) -> list:
        from app.themes.models import Theme
        themes = list((await db.execute(select(Theme).where(Theme.id.in_(theme_ids)))).scalars().all())
        unknown = sorted(set(theme_ids) - {t.id for t in themes})
        if unknown:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Themes not found: {unknown}")
        return themes

    @staticmethod
    async def create_catalogue(db: AsyncSession, data: CatalogueCreate) -> Catalogue:
        """Create a new catalogue and associate with themes."""
        # 1. Check for slug uniqueness
        existing = await CatalogueService.get_catalogue_by_slug(db, data.slug)
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Catalogue with slug '{data.slug}' already exists."
            )

        await CatalogueService._require_category(db, data.category_id)

        # 2. Fetch Themes early to avoid lazy loading after flush
        themes = []
        if data.theme_ids:
            themes = await CatalogueService._themes_or_404(db, data.theme_ids)

        # 3. Create base entity
        published_at = data.published_at
        if published_at and published_at.tzinfo:
            published_at = published_at.replace(tzinfo=None)

        catalogue = Catalogue(
            title=data.title,
            slug=data.slug,
            description=data.description,
            product_count=data.product_count,
            price_range=data.price_range,
            pages=data.pages,
            status=data.status,
            is_featured=data.is_featured,
            meta_description=data.meta_description,
            category_id=data.category_id,
            published_at=published_at,
            themes=themes  # Assign themes here before flush
        )
        
        if data.status == CatalogueStatus.PUBLISHED and not catalogue.published_at:
            catalogue.published_at = datetime.utcnow()

        db.add(catalogue)
        await db.flush()
        await db.commit()
        
        # 4. Return with all relationships loaded (avoiding lazy load issues)
        return await CatalogueService.get_catalogue_by_id(db, catalogue.id)

    @staticmethod
    async def update_catalogue(
        db: AsyncSession, catalogue_id: int, data: CatalogueUpdate
    ) -> Catalogue:
        """Update an existing catalogue entity."""
        catalogue = await CatalogueService.get_catalogue_by_id(db, catalogue_id)
        if not catalogue:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Catalogue not found."
            )

        # 1. Check for slug uniqueness if updating slug
        if data.slug and data.slug != catalogue.slug:
            existing = await CatalogueService.get_catalogue_by_slug(db, data.slug)
            if existing:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Catalogue with slug '{data.slug}' already exists."
                )

        if "category_id" in data.model_fields_set:
            await CatalogueService._require_category(db, data.category_id)

        # 2. Handle Status Transition (Publishing timestamp)
        published_at = data.published_at
        if published_at and published_at.tzinfo:
            published_at = published_at.replace(tzinfo=None)

        if data.status == CatalogueStatus.PUBLISHED and catalogue.status != CatalogueStatus.PUBLISHED:
            if not published_at:
                catalogue.published_at = datetime.utcnow()
            else:
                catalogue.published_at = published_at
        elif published_at:
            catalogue.published_at = published_at

        # 3. Update basic fields
        update_dict = data.model_dump(exclude_unset=True, exclude={"theme_ids"})
        for key, value in update_dict.items():
            setattr(catalogue, key, value)

        # 4. Update Themes association if provided
        if data.theme_ids is not None:
            # Clear existing associations for this catalogue
            # (In async, reassigning the collection triggers automatic mapping)
            catalogue.themes = await CatalogueService._themes_or_404(db, data.theme_ids)

        await db.commit()
        await db.refresh(catalogue)
        return catalogue

    @staticmethod
    async def delete_catalogue(db: AsyncSession, catalogue_id: int) -> bool:
        """Standard hard-delete of a catalogue (m2m records handled by Cascades)."""
        catalogue = await CatalogueService.get_catalogue_by_id(db, catalogue_id)
        if not catalogue:
            return False

        await db.delete(catalogue)
        await db.commit()
        return True

    @staticmethod
    async def update_file_urls(
        db: AsyncSession, 
        catalogue_id: int, 
        file_url: Optional[str] = None, 
        file_public_id: Optional[str] = None,
        thumbnail_url: Optional[str] = None,
        thumbnail_public_id: Optional[str] = None
    ) -> Catalogue:
        """Specifically update file/thumbnail URLs for a catalogue."""
        catalogue = await CatalogueService.get_catalogue_by_id(db, catalogue_id)
        if not catalogue:
             raise HTTPException(status_code=404, detail="Catalogue not found")
        
        if file_url:
            catalogue.file_url = file_url
            catalogue.file_public_id = file_public_id
        if thumbnail_url:
            catalogue.thumbnail_url = thumbnail_url
            catalogue.thumbnail_public_id = thumbnail_public_id
            
        await db.commit()
        await db.refresh(catalogue)
        return catalogue

    @staticmethod
    async def bulk_delete_catalogues(
        db: AsyncSession, ids: List[int]
    ) -> int:
        """Bulk delete multiple catalogues."""
        from sqlalchemy import delete
        stmt = delete(Catalogue).where(Catalogue.id.in_(ids))
        result = await db.execute(stmt)
        await db.commit()
        return result.rowcount

    @staticmethod
    async def bulk_update_status(
        db: AsyncSession, ids: List[int], status: CatalogueStatus
    ) -> int:
        """Update status for multiple catalogues."""
        from sqlalchemy import update
        values = {"status": status}
        if status == CatalogueStatus.PUBLISHED:
            values["published_at"] = datetime.utcnow()
            
        stmt = update(Catalogue).where(
            Catalogue.id.in_(ids)
        ).values(**values)
        
        result = await db.execute(stmt)
        await db.commit()
        return result.rowcount

    # --- Catalogue Categories ---
    
    @staticmethod
    async def get_categories(db: AsyncSession) -> List[CatalogueCategory]:
        """Fetch all catalogue categories."""
        stmt = select(CatalogueCategory).order_by(CatalogueCategory.name)
        result = await db.execute(stmt)
        return list(result.scalars().all())

    @staticmethod
    async def create_category(db: AsyncSession, data: CatalogueCategoryCreate) -> CatalogueCategory:
        """Create a new catalogue category."""
        # Check uniqueness
        stmt = select(CatalogueCategory).where(
            or_(CatalogueCategory.slug == data.slug, CatalogueCategory.name == data.name)
        )
        existing = (await db.execute(stmt)).scalars().first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Catalogue category with this name or slug already exists."
            )
            
        category = CatalogueCategory(**data.model_dump())
        db.add(category)
        await db.flush()
        await db.commit()
        return category
