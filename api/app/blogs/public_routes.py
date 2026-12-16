"""
Blog Public Routes

Guest-facing endpoints for viewing published blogs.
"""

from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.blogs.service import BlogService
from app.blogs.enums import BlogTargetPage
from app.blogs.schemas import BlogResponseFull, BlogPaginationResponse
from app.core.pagination import PaginatedParams

router = APIRouter(prefix="/blogs", tags=["Blog Content"])  # mounted under /public


@router.get("/", response_model=BlogPaginationResponse)
async def list_blogs_public(
    params: PaginatedParams = Depends(),
    target_page: Optional[BlogTargetPage] = None,
    db: AsyncSession = Depends(get_session),
):
    """View all published and scheduled blogs for guest users."""
    return await BlogService.list_blogs_public(db, params, target_page)


@router.get("/{slug}", response_model=BlogResponseFull)
async def get_blog_public(slug: str, db: AsyncSession = Depends(get_session)):
    """Retrieve full details of a published blog by its URL slug."""
    blog = await BlogService.get_blog_by_slug(db, slug)

    # 1. Check if exists
    if not blog:
        raise HTTPException(status_code=404, detail="Blog not found.")

    # 2. Check if published and scheduled
    # We could do a more complex check here, but the public service usually filters correctly.
    # We re-verify here to prevent direct access to drafts via SLUG.
    if blog.step < 3 or not blog.is_active or blog.is_deleted:
        raise HTTPException(status_code=403, detail="This content is not available.")

    return blog
