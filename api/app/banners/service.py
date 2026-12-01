"""
Banner Service

Refactored Service Layer supporting Multi-Step Workflow (Draft -> Media -> Activation).
Ensures data integrity and strict step-progression rules.
"""

from datetime import datetime, timezone
from typing import Optional, List, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, or_, update
from fastapi import HTTPException, status

from app.banners.models import Banner
from app.banners.enums import BannerStatus, TargetPage
from app.banners.schemas import (
    BannerCreateStep1, BannerUpdateStep1, BannerUpdateStep2, BannerUpdateStep3
)
from app.core.pagination import paginate_query, PaginatedParams


class BannerService:
    """Production-grade Banner Management Logic"""

    @staticmethod
    def _ensure_naive_utc(dt: Optional[datetime]) -> Optional[datetime]:
        """Convert a datetime to UTC and strip timezone info for naive storage."""
        if dt is None:
            return None
        if dt.tzinfo is not None:
            return dt.astimezone(timezone.utc).replace(tzinfo=None)
        return dt

    @staticmethod
    async def get_banner_by_id(db: AsyncSession, banner_id: int) -> Optional[Banner]:
        """Get a single banner by ID, excluding soft-deleted ones."""
        stmt = select(Banner).where(
            and_(Banner.id == banner_id, Banner.is_deleted == False)
        )
        result = await db.execute(stmt)
        return result.scalar_one_or_none()

    @staticmethod
    async def list_banners_admin(
        db: AsyncSession,
        params: PaginatedParams,
        target_page: Optional[TargetPage] = None,
        status_filter: Optional[BannerStatus] = None,
    ) -> Dict[str, Any]:
        """Listing for admin users with full filtering."""
        stmt = select(Banner).where(Banner.is_deleted == False)

        if target_page:
            stmt = stmt.where(Banner.target_page == target_page)
        if status_filter:
            stmt = stmt.where(Banner.status == status_filter)

        return await paginate_query(
            db=db,
            query=stmt,
            model=Banner,
            params=params,
            search_fields=["title", "description"]
        )

    @staticmethod
    async def list_banners_public(
        db: AsyncSession,
        target_page: TargetPage
    ) -> List[Banner]:
        """
        Public Listing: Returns only ACTIVE banners within their schedule range.
        Logic: is_active=True AND step=3 AND (always_active=True OR (now BETWEEN start AND end))
        """
        now = datetime.now(timezone.utc).replace(tzinfo=None)

        stmt = select(Banner).where(
            and_(
                Banner.is_deleted == False,
                Banner.target_page == target_page,
                Banner.is_active == True,
                Banner.step == 3,
                or_(
                    Banner.always_active == True,
                    and_(
                        Banner.start_date <= now,
                        Banner.end_date >= now
                    )
                )
            )
        ).order_by(Banner.created_at.desc())

        result = await db.execute(stmt)
        return list(result.scalars().all())

    # --- MULTI-STEP CRUD WORKFLOW ---

    @staticmethod
    async def create_step_1(
        db: AsyncSession,
        data: BannerCreateStep1,
        user_id: int
    ) -> Banner:
        """Step 1: Content & Targeting. Creates a new Draft."""
        banner = Banner(
            **data.model_dump(),
            step=1,
            status=BannerStatus.DRAFT,
            created_by_id=user_id,
            updated_by_id=user_id
        )
        db.add(banner)
        await db.commit()
        await db.refresh(banner)
        return banner

    @staticmethod
    async def update_step_1(
        db: AsyncSession,
        banner_id: int,
        data: BannerUpdateStep1,
        user_id: int
    ) -> Banner:
        """Autosave for Step 1."""
        banner = await BannerService.get_banner_by_id(db, banner_id)
        if not banner:
            raise HTTPException(status_code=404, detail="Banner not found.")

        update_data = data.model_dump(exclude_unset=True)
        for key, value in update_data.items():
            setattr(banner, key, value)

        banner.updated_by_id = user_id
        await db.commit()
        await db.refresh(banner)
        return banner

    @staticmethod
    async def update_step_2(
        db: AsyncSession,
        banner_id: int,
        data: BannerUpdateStep2,
        user_id: int
    ) -> Banner:
        """Step 2: Media. Only allowed if Step 1 is in progress or completed."""
        banner = await BannerService.get_banner_by_id(db, banner_id)
        if not banner:
            raise HTTPException(status_code=404, detail="Banner not found.")

        # In a real CMS, step progression is usually sequential, 
        # but we allow Step 2 update any time Step 1 is available.
        banner.desktop_image_url = data.desktop_image_url
        banner.mobile_image_url = data.mobile_image_url
        
        # Advance step to 2 if currently at step 1
        if banner.step == 1:
            banner.step = 2

        banner.updated_by_id = user_id
        await db.commit()
        await db.refresh(banner)
        return banner

    @staticmethod
    async def update_step_3(
        db: AsyncSession,
        banner_id: int,
        data: BannerUpdateStep3,
        user_id: int
    ) -> Banner:
        """Step 3: Schedule & Activation. Finalizes banner."""
        banner = await BannerService.get_banner_by_id(db, banner_id)
        if not banner:
            raise HTTPException(status_code=404, detail="Banner not found.")

        # 1. Validation: Cannot finalize if Step 2 Media is missing
        if not banner.desktop_image_url or not banner.mobile_image_url:
            raise HTTPException(
                status_code=400, 
                detail="Step 2 (Media) must be completed before scheduling."
            )

        # 2. Scheduling Logic: If not always active, start_date is required
        if not data.always_active and not data.start_date:
            raise HTTPException(
                status_code=400,
                detail="Start date is required if banner is not always active."
            )

        # 3. Apply updates
        banner.is_active = data.is_active
        banner.always_active = data.always_active
        banner.start_date = BannerService._ensure_naive_utc(data.start_date)
        banner.end_date = BannerService._ensure_naive_utc(data.end_date)
        
        # 4. Update Step & Status
        banner.step = 3
        if banner.is_active:
            banner.status = BannerStatus.ACTIVE
        else:
            banner.status = BannerStatus.COMPLETED

        banner.updated_by_id = user_id
        await db.commit()
        await db.refresh(banner)
        return banner

    @staticmethod
    async def soft_delete_banner(db: AsyncSession, banner_id: int, user_id: int) -> bool:
        """Soft delete for data integrity and undo support."""
        banner = await BannerService.get_banner_by_id(db, banner_id)
        if not banner:
            return False

        banner.is_deleted = True
        banner.deleted_at = datetime.now(timezone.utc).replace(tzinfo=None)
        banner.updated_by_id = user_id
        
        await db.commit()
        return True

    @staticmethod
    async def bulk_delete_banners(db: AsyncSession, ids: List[int], user_id: int) -> int:
        """Bulk soft delete multiple banners."""
        now = datetime.now(timezone.utc).replace(tzinfo=None)
        stmt = (
            update(Banner)
            .where(and_(Banner.id.in_(ids), Banner.is_deleted == False))
            .values(
                is_deleted=True,
                deleted_at=now,
                updated_by_id=user_id
            )
        )
        result = await db.execute(stmt)
        await db.commit()
        return result.rowcount  # type: ignore
    
    @staticmethod
    async def bulk_update_status(db: AsyncSession, ids: List[int], is_active: bool, user_id: int) -> int:
        """Bulk update visibility status for multiple banners."""
        stmt = (
            update(Banner)
            .where(and_(Banner.id.in_(ids), Banner.is_deleted == False))
            .values(
                is_active=is_active,
                updated_by_id=user_id
            )
        )
        result = await db.execute(stmt)
        await db.commit()
        return result.rowcount  # type: ignore
