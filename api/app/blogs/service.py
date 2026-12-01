"""
Blog Service

Refactored Service Layer supporting Multi-Step Workflow (Draft -> Media -> Activation).
Ensures data integrity, slug uniqueness, and strict step-progression rules.
"""

import re
from datetime import datetime, timezone
from typing import Optional, List, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, or_, update, func
from fastapi import HTTPException, status, UploadFile

from app.blogs.models import Blog
from app.blogs.enums import BlogStatus, BlogTargetPage
from app.blogs.schemas import (
    BlogCreateStep1, BlogUpdateStep1, BlogUpdateStep2, BlogUpdateStep3
)
from app.core.pagination import paginate_query, PaginatedParams


class BlogService:
    """Production-grade Blog Management Logic"""

    @staticmethod
    def _ensure_naive_utc(dt: Optional[datetime]) -> Optional[datetime]:
        """Convert a datetime to UTC and strip timezone info for naive storage."""
        if dt is None:
            return None
        if dt.tzinfo is not None:
            return dt.astimezone(timezone.utc).replace(tzinfo=None)
        return dt

    @staticmethod
    async def _generate_unique_slug(db: AsyncSession, title: str) -> str:
        """
        Generate a URL-friendly unique slug from the title.
        Example: "My New Blog" -> "my-new-blog", "my-new-blog-1"
        """
        # Basic slugify
        base_slug = re.sub(r"[^\w\s-]", "", title).strip().lower()
        base_slug = re.sub(r"[\s_-]+", "-", base_slug)
        
        slug = base_slug
        counter = 1
        
        while True:
            stmt = select(Blog).where(Blog.slug == slug)
            result = await db.execute(stmt)
            if not result.scalar_one_or_none():
                return slug
            
            slug = f"{base_slug}-{counter}"
            counter += 1

    @staticmethod
    def _validate_content_blocks(blocks: Optional[List[Any]]) -> List[Dict[str, Any]]:
        """
        Validates that content blocks have unique and sequential order (1, 2, 3...).
        Returns a list of dicts sorted by order.
        """
        if not blocks:
            return []
            
        # Convert to dicts if they are Pydantic models
        block_dicts = [b if isinstance(b, dict) else b.model_dump() for b in blocks]
        
        # Sort by order
        sorted_blocks = sorted(block_dicts, key=lambda x: x.get("order", 0))
        
        # Validate sequential ordering starting from 1
        for i, block in enumerate(sorted_blocks, start=1):
            if block.get("order") != i:
                raise HTTPException(
                    status_code=400,
                    detail=f"Content blocks must have unique and sequential order starting from 1. Expected order {i}, found {block.get('order')}."
                )
        
        return sorted_blocks

    @staticmethod
    async def get_blog_by_id(db: AsyncSession, blog_id: int) -> Optional[Blog]:
        """Get a single blog by ID, excluding soft-deleted ones."""
        stmt = select(Blog).where(
            and_(Blog.id == blog_id, Blog.is_deleted == False)
        )
        result = await db.execute(stmt)
        return result.scalar_one_or_none()

    @staticmethod
    async def get_blog_by_slug(db: AsyncSession, slug: str) -> Optional[Blog]:
        """Get a single blog by slug, excluding soft-deleted ones."""
        stmt = select(Blog).where(
            and_(Blog.slug == slug, Blog.is_deleted == False)
        )
        result = await db.execute(stmt)
        return result.scalar_one_or_none()

    @staticmethod
    async def list_blogs_admin(
        db: AsyncSession,
        params: PaginatedParams,
        target_page: Optional[BlogTargetPage] = None,
        status_filter: Optional[BlogStatus] = None,
    ) -> Dict[str, Any]:
        """Listing for admin users with full filtering."""
        stmt = select(Blog).where(Blog.is_deleted == False)

        if target_page:
            stmt = stmt.where(Blog.target_page == target_page)
        if status_filter:
            stmt = stmt.where(Blog.status == status_filter)

        return await paginate_query(
            db=db,
            query=stmt,
            model=Blog,
            params=params,
            search_fields=["title", "description", "meta_description"]
        )

    @staticmethod
    async def list_blogs_public(
        db: AsyncSession,
        params: PaginatedParams,
        target_page: Optional[BlogTargetPage] = None
    ) -> Dict[str, Any]:
        """
        Public Listing: Returns only ACTIVE blogs within their schedule range.
        Logic: is_active=True AND step=3 AND (always_active=True OR (now BETWEEN start AND end))
        """
        now = datetime.now(timezone.utc).replace(tzinfo=None)

        stmt = select(Blog).where(
            and_(
                Blog.is_deleted == False,
                Blog.is_active == True,
                Blog.step == 3,
                or_(
                    Blog.always_active == True,
                    and_(
                        Blog.start_date <= now,
                        Blog.end_date >= now
                    )
                )
            )
        )

        if target_page:
            stmt = stmt.where(Blog.target_page == target_page)

        stmt = stmt.order_by(Blog.created_at.desc())

        return await paginate_query(
            db=db,
            query=stmt,
            model=Blog,
            params=params,
            search_fields=["title", "description"]
        )

    # --- MULTI-STEP CRUD WORKFLOW ---

    @staticmethod
    async def create_step_1(
        db: AsyncSession,
        data: BlogCreateStep1,
        user_id: int
    ) -> Blog:
        """Step 1: Content & Targeting. Creates a new Draft with auto-slug."""
        slug = await BlogService._generate_unique_slug(db, data.title)
        
        # Validate and sort content blocks
        validated_blocks = BlogService._validate_content_blocks(data.content_blocks)
        
        blog = Blog(
            **data.model_dump(exclude={"content_blocks"}),
            content_blocks=validated_blocks,
            slug=slug,
            step=1,
            status=BlogStatus.DRAFT,
            created_by_id=user_id,
            updated_by_id=user_id
        )
        db.add(blog)
        await db.commit()
        await db.refresh(blog)
        return blog

    @staticmethod
    async def update_step_1(
        db: AsyncSession,
        blog_id: int,
        data: BlogUpdateStep1,
        user_id: int
    ) -> Blog:
        """Autosave for Step 1. Handles title/slug updates if needed."""
        blog = await BlogService.get_blog_by_id(db, blog_id)
        if not blog:
            raise HTTPException(status_code=404, detail="Blog not found.")

        update_data = data.model_dump(exclude_unset=True)
        
        # Validate and sort content blocks if provided
        if "content_blocks" in update_data:
            update_data["content_blocks"] = BlogService._validate_content_blocks(update_data["content_blocks"])
            
        # If title changes, regenerate slug
        if "title" in update_data and update_data["title"] != blog.title:
            update_data["slug"] = await BlogService._generate_unique_slug(db, update_data["title"])

        for key, value in update_data.items():
            setattr(blog, key, value)

        blog.updated_by_id = user_id
        await db.commit()
        await db.refresh(blog)
        return blog

    @staticmethod
    async def update_step_2(
        db: AsyncSession,
        blog_id: int,
        data: BlogUpdateStep2,
        user_id: int
    ) -> Blog:
        """
        Step 2: Media Upload.
        Updates top-level media URLs (Desktop, Mobile, Thumbnail).
        """
        blog = await BlogService.get_blog_by_id(db, blog_id)
        if not blog:
            raise HTTPException(status_code=404, detail="Blog not found.")

        # Update media fields (provided or existing)
        if data.desktop_image_url:
            blog.desktop_image_url = data.desktop_image_url
        if data.mobile_image_url:
            blog.mobile_image_url = data.mobile_image_url
        if data.thumbnail_url:
            blog.thumbnail_url = data.thumbnail_url

        # Advance step
        if blog.step == 1:
            blog.step = 2

        blog.updated_by_id = user_id
        await db.commit()
        await db.refresh(blog)
        return blog

    @staticmethod
    async def update_step_3(
        db: AsyncSession,
        blog_id: int,
        data: BlogUpdateStep3,
        user_id: int
    ) -> Blog:
        """Step 3: Schedule & Activation. Finalizes blog content."""
        blog = await BlogService.get_blog_by_id(db, blog_id)
        if not blog:
            raise HTTPException(status_code=404, detail="Blog not found.")

        # 1. Validation: Cannot finalize if Step 2 Media is missing
        if not blog.desktop_image_url or not blog.mobile_image_url or not blog.thumbnail_url:
            raise HTTPException(
                status_code=400, 
                detail="Step 2 (Media) must be completed (desktop, mobile, and thumbnail) before scheduling."
            )

        # 2. Scheduling Logic: If not always active, start_date is required
        if not data.always_active and not data.start_date:
            raise HTTPException(
                status_code=400,
                detail="Start date is required if blog is not always active."
            )
            
        if data.start_date and data.end_date and data.end_date <= data.start_date:
            raise HTTPException(
                status_code=400,
                detail="End date must be after the start date."
            )

        # 3. Apply updates
        blog.is_active = data.is_active
        blog.always_active = data.always_active
        blog.start_date = BlogService._ensure_naive_utc(data.start_date)
        blog.end_date = BlogService._ensure_naive_utc(data.end_date)
        
        # 4. Update Step & Status
        blog.step = 3
        if blog.is_active:
            blog.status = BlogStatus.PUBLISHED
        else:
            blog.status = BlogStatus.DRAFT # Or COMPLETED if we prefer

        blog.updated_by_id = user_id
        await db.commit()
        await db.refresh(blog)
        return blog

    @staticmethod
    async def bulk_delete_blogs(db: AsyncSession, ids: List[int], user_id: int) -> int:
        """Bulk soft delete multiple blogs."""
        now = datetime.now(timezone.utc).replace(tzinfo=None)
        stmt = (
            update(Blog)
            .where(and_(Blog.id.in_(ids), Blog.is_deleted == False))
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
        """Bulk update activation status for multiple blogs."""
        stmt = (
            update(Blog)
            .where(and_(Blog.id.in_(ids), Blog.is_deleted == False))
            .values(
                is_active=is_active,
                updated_by_id=user_id
            )
        )
        result = await db.execute(stmt)
        await db.commit()
        return result.rowcount  # type: ignore
