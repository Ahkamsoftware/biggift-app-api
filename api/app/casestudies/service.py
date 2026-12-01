from datetime import datetime, timezone
from typing import Optional, List, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, or_, update
from fastapi import HTTPException, status

from app.casestudies.models import CaseStudy
from app.casestudies.schemas import CaseStudyCreate, CaseStudyUpdate
from app.casestudies.enums import CaseStudyStatus
from app.casestudies.utils import generate_slug
from app.core.pagination import paginate_query, PaginatedParams


class CaseStudyService:
    """
    Case Study Service Layer (Refactored)
    ====================================
    Handles production-grade business logic for Case Studies, ensuring
    strict data structure and validation.
    """

    @staticmethod
    async def get_case_studies(
        db: AsyncSession,
        params: PaginatedParams,
        industry: Optional[str] = None,
        is_featured: Optional[bool] = None,
        status_filter: Optional[CaseStudyStatus] = None,
        include_deleted: bool = False,
    ) -> Dict[str, Any]:
        """Retrieve case studies with search across title, client, and challenge."""
        stmt = select(CaseStudy)
        
        filters = []
        if not include_deleted:
            filters.append(CaseStudy.is_deleted == False)
            
        if industry:
            filters.append(CaseStudy.industry.ilike(f"%{industry}%"))
        if is_featured is not None:
            filters.append(CaseStudy.is_featured == is_featured)
        if status_filter:
            filters.append(CaseStudy.status == status_filter)
            
        if filters:
            stmt = stmt.where(and_(*filters))
            
        # Search fields: title, client_name, challenge
        search_fields = ["title", "client_name", "challenge"]
        
        return await paginate_query(
            db=db,
            query=stmt,
            model=CaseStudy,
            params=params,
            search_fields=search_fields
        )

    @staticmethod
    async def get_case_study_by_id(db: AsyncSession, study_id: int) -> Optional[CaseStudy]:
        """Fetch a single case study by ID."""
        stmt = select(CaseStudy).where(
            and_(CaseStudy.id == study_id, CaseStudy.is_deleted == False)
        )
        result = await db.execute(stmt)
        return result.scalar_one_or_none()

    @staticmethod
    async def get_case_study_by_slug(db: AsyncSession, slug: str) -> Optional[CaseStudy]:
        """Fetch a single study by slug (for public view). Returns only Published."""
        stmt = select(CaseStudy).where(
            and_(
                CaseStudy.slug == slug, 
                CaseStudy.status == CaseStudyStatus.PUBLISHED,
                CaseStudy.is_deleted == False
            )
        )
        result = await db.execute(stmt)
        return result.scalar_one_or_none()

    @staticmethod
    def _ensure_naive_utc(dt: Optional[datetime]) -> Optional[datetime]:
        """Convert a datetime to UTC and strip timezone info for naive storage."""
        if dt is None:
            return None
        if dt.tzinfo is not None:
            return dt.astimezone(timezone.utc).replace(tzinfo=None)
        return dt

    @staticmethod
    async def create_case_study(
        db: AsyncSession, data: CaseStudyCreate, user_id: int
    ) -> CaseStudy:
        """Create a new case study with auto-slug and validation."""
        # 1. Handle Slug Generation
        slug = data.slug or generate_slug(data.title)
        
        # Check for uniqueness
        stmt = select(CaseStudy).where(CaseStudy.slug == slug)
        existing = await db.execute(stmt)
        if existing.scalar_one_or_none():
            # If user provided the slug, it must be unique.
            # If auto-gen, we could potentially append a suffix, but strictly unique is safer.
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Case study with slug '{slug}' already exists."
            )

        # 2. Publication Logic
        published_at = CaseStudyService._ensure_naive_utc(data.published_at)
        if data.status == CaseStudyStatus.PUBLISHED and not published_at:
            published_at = datetime.now(timezone.utc).replace(tzinfo=None)

        # 3. Persistence
        # The 'highlights' field in data is already parsed to List[str] by the CaseStudyBase field_validator
        study = CaseStudy(
            **data.model_dump(exclude={"slug", "published_at"}),
            slug=slug,
            published_at=published_at,
            created_by_id=user_id,
            updated_by_id=user_id
        )
        
        db.add(study)
        await db.commit()
        await db.refresh(study)
        return study

    @staticmethod
    async def update_case_study(
        db: AsyncSession, study_id: int, data: CaseStudyUpdate, user_id: int
    ) -> CaseStudy:
        """Update an existing study with selective field merges."""
        study = await CaseStudyService.get_case_study_by_id(db, study_id)
        if not study:
            raise HTTPException(status_code=404, detail="Case study not found.")

        update_data = data.model_dump(exclude_unset=True)
        
        # 1. Handle Slug changes
        if "slug" in update_data and update_data["slug"] != study.slug:
            stmt = select(CaseStudy).where(CaseStudy.slug == update_data["slug"])
            existing = await db.execute(stmt)
            if existing.scalar_one_or_none():
                 raise HTTPException(status_code=400, detail="Slug already in use.")
        elif "title" in update_data and not data.slug and update_data["title"] != study.title:
            # Optionally update slug if title changes and no explicit slug provided?
            # Usually safer NOT to change slugs of existing content for SEO,
            # unless it's a draft. For now, we only change if explicitly passed.
            pass

        # 2. Handle Publication transitions
        if update_data.get("status") == CaseStudyStatus.PUBLISHED:
            # Normalize both incoming and existing status updates
            if "published_at" in update_data:
                update_data["published_at"] = CaseStudyService._ensure_naive_utc(update_data["published_at"])
                
            if not update_data.get("published_at") and not study.published_at:
                update_data["published_at"] = datetime.now(timezone.utc).replace(tzinfo=None)

        # 3. Apply updates
        for key, value in update_data.items():
            setattr(study, key, value)
            
        study.updated_by_id = user_id
        study.updated_at = datetime.now(timezone.utc).replace(tzinfo=None)

        await db.commit()
        await db.refresh(study)
        return study

    @staticmethod
    async def soft_delete_case_study(db: AsyncSession, study_id: int) -> bool:
        """Soft delete a case study."""
        study = await CaseStudyService.get_case_study_by_id(db, study_id)
        if not study:
            return False
            
        study.is_deleted = True
        study.deleted_at = datetime.now(timezone.utc).replace(tzinfo=None)
        await db.commit()
        return True

    @staticmethod
    async def update_media_urls(
        db: AsyncSession,
        study_id: int,
        desktop_banner_url: Optional[str] = None,
        mobile_banner_url: Optional[str] = None,
        thumbnail_url: Optional[str] = None,
    ) -> CaseStudy:
        """Update media asset URLs after Cloudinary upload."""
        study = await CaseStudyService.get_case_study_by_id(db, study_id)
        if not study:
            raise HTTPException(status_code=404, detail="Case study not found.")
            
        if desktop_banner_url:
            study.desktop_banner_url = desktop_banner_url
        if mobile_banner_url:
            study.mobile_banner_url = mobile_banner_url
        if thumbnail_url:
            study.thumbnail_url = thumbnail_url
            
        await db.commit()
        await db.refresh(study)
        return study

    @staticmethod
    async def bulk_delete_case_studies(
        db: AsyncSession, ids: List[int], user_id: int
    ) -> int:
        """Soft delete multiple case studies."""
        stmt = update(CaseStudy).where(
            and_(CaseStudy.id.in_(ids), CaseStudy.is_deleted == False)
        ).values(
            is_deleted=True,
            deleted_at=datetime.now(timezone.utc).replace(tzinfo=None)
        )
        result = await db.execute(stmt)
        await db.commit()
        return result.rowcount

    @staticmethod
    async def bulk_update_status(
        db: AsyncSession, ids: List[int], status: CaseStudyStatus, user_id: int
    ) -> int:
        """Update status for multiple case studies."""
        values = {"status": status, "updated_by_id": user_id, "updated_at": datetime.now(timezone.utc).replace(tzinfo=None)}
        if status == CaseStudyStatus.PUBLISHED:
            values["published_at"] = datetime.now(timezone.utc).replace(tzinfo=None)
            
        stmt = update(CaseStudy).where(
            and_(CaseStudy.id.in_(ids), CaseStudy.is_deleted == False)
        ).values(**values)
        
        result = await db.execute(stmt)
        await db.commit()
        return result.rowcount
