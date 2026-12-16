"""
Content API Routes
"""

from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import RedirectResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.db import get_session
from app.auth.dependencies import get_current_user
from app.rbac.dependencies import require_permission, PermissionChecker
from app.users.models import User
from app.cms.models import Content
from app.cms.enums import ContentStatus, ContentType
from app.cms.schemas import (
    ContentCreate,
    ContentUpdate,
    ContentPublish,
    ContentReject,
    ContentUnpublish,
    ContentResponse,
    ContentVersionResponse,
)
from app.cms.content_service import ContentService


router = APIRouter(prefix="/content", tags=["ADMIN - CONTENT"])


@router.post("/", response_model=ContentResponse, status_code=status.HTTP_201_CREATED)
async def create_content(
    content_data: ContentCreate,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(PermissionChecker("CONTENT_CREATE")),
):
    """
    Create a new content draft.

    Requires: CONTENT_CREATE permission
    """
    try:
        content = await ContentService.create_draft(
            db=db,
            content_type=content_data.content_type,
            title=content_data.title,
            slug=content_data.slug,
            user=current_user,
            content=content_data.content,
            excerpt=content_data.excerpt,
            meta_title=content_data.meta_title,
            meta_description=content_data.meta_description,
            og_title=content_data.og_title,
            og_description=content_data.og_description,
            og_image_url=content_data.og_image_url,
            is_always_active=content_data.is_always_active,
            extra_metadata=content_data.extra_metadata,
        )
        return content
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


from app.core.pagination import PaginatedParams, PaginatedResponse


@router.get("/", response_model=PaginatedResponse[ContentResponse])
async def list_content(
    params: PaginatedParams = Depends(),
    content_type: Optional[ContentType] = Query(None),
    status: Optional[ContentStatus] = Query(None),
    db: AsyncSession = Depends(get_session),
    current_user: Optional[User] = Depends(get_current_user),
):
    """List content with standardized pagination and visibility rules."""
    # Check if user can view drafts
    can_view_drafts = False
    if current_user:
        # Check if user has CONTENT_VIEW_DRAFT permission
        from app.rbac.services import PermissionResolver

        user_permissions = await PermissionResolver.resolve_user_permissions(
            db, current_user
        )
        can_view_drafts = PermissionResolver.check_permission(
            current_user, user_permissions, "CONTENT_VIEW_DRAFT"
        )

    if can_view_drafts:
        return await ContentService.list_all_content(
            db=db, params=params, content_type=content_type, status=status
        )
    else:
        # Return only published content
        return await ContentService.get_published_content(
            db=db, params=params, content_type=content_type
        )


@router.get("/{content_id}", response_model=ContentResponse)
async def get_content(
    content_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: Optional[User] = Depends(get_current_user),
):
    """Get content by ID with visibility verification."""
    stmt = select(Content).where(Content.id == content_id)
    result = await db.execute(stmt)
    content = result.scalar_one_or_none()
    if not content:
        raise HTTPException(status_code=404, detail="Content not found")

    # Check access
    can_view_drafts = current_user is not None  # Simplified check
    if not can_view_drafts and content.status != ContentStatus.PUBLISHED:
        raise HTTPException(status_code=404, detail="Content not found")

    return content


@router.put("/{content_id}", response_model=ContentResponse)
async def update_content(
    content_id: int,
    content_data: ContentUpdate,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(PermissionChecker("CONTENT_UPDATE")),
):
    """
    Update content draft.

    Requires: CONTENT_UPDATE permission
    """
    stmt = select(Content).where(Content.id == content_id)
    result = await db.execute(stmt)
    content = result.scalar_one_or_none()
    if not content:
        raise HTTPException(status_code=404, detail="Content not found")

    try:
        # Build updates dict from non-None fields
        updates = {
            k: v
            for k, v in content_data.dict(exclude_unset=True).items()
            if v is not None
        }

        content = await ContentService.update_draft(db, content, current_user, **updates)
        return content
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/{content_id}/submit", response_model=ContentResponse)
async def submit_for_review(
    content_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(PermissionChecker("CONTENT_CREATE")),
):
    """
    Submit content for review.

    Requires: CONTENT_CREATE permission
    """
    stmt = select(Content).where(Content.id == content_id)
    result = await db.execute(stmt)
    content = result.scalar_one_or_none()
    if not content:
        raise HTTPException(status_code=404, detail="Content not found")

    try:
        content = await ContentService.submit_for_review(
            db=db, content=content, user=current_user
        )
        return content
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/{content_id}/approve", response_model=ContentResponse)
async def approve_content(
    content_id: int,
    notes: Optional[str] = None,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(PermissionChecker("CONTENT_REVIEW")),
):
    """
    Approve content (moves to PUBLISHED queue).

    Requires: CONTENT_REVIEW permission
    """
    stmt = select(Content).where(Content.id == content_id)
    result = await db.execute(stmt)
    content = result.scalar_one_or_none()
    if not content:
        raise HTTPException(status_code=404, detail="Content not found")

    try:
        content = await ContentService.approve_content(
            db=db, content=content, reviewer=current_user, notes=notes
        )
        return content
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/{content_id}/reject", response_model=ContentResponse)
async def reject_content(
    content_id: int,
    reject_data: ContentReject,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(PermissionChecker("CONTENT_REVIEW")),
):
    """
    Reject content (returns to DRAFT).

    Requires: CONTENT_REVIEW permission
    """
    stmt = select(Content).where(Content.id == content_id)
    result = await db.execute(stmt)
    content = result.scalar_one_or_none()
    if not content:
        raise HTTPException(status_code=404, detail="Content not found")

    try:
        content = await ContentService.reject_content(
            db=db, content=content, reviewer=current_user, reason=reject_data.reason
        )
        return content
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/{content_id}/publish", response_model=ContentResponse)
async def publish_content(
    content_id: int,
    publish_data: ContentPublish,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(PermissionChecker("CONTENT_PUBLISH")),
):
    """
    Publish content immediately or schedule for later.

    Requires: CONTENT_PUBLISH permission
    """
    stmt = select(Content).where(Content.id == content_id)
    result = await db.execute(stmt)
    content = result.scalar_one_or_none()
    if not content:
        raise HTTPException(status_code=404, detail="Content not found")

    try:
        content = await ContentService.publish_content(
            db=db,
            content=content,
            publisher=current_user,
            scheduled_at=publish_data.scheduled_at,
        )
        return content
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/{content_id}/unpublish", response_model=ContentResponse)
async def unpublish_content(
    content_id: int,
    unpublish_data: ContentUnpublish,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(PermissionChecker("CONTENT_PUBLISH")),
):
    """
    Unpublish content (temporarily hide).

    Requires: CONTENT_PUBLISH permission
    """
    stmt = select(Content).where(Content.id == content_id)
    result = await db.execute(stmt)
    content = result.scalar_one_or_none()
    if not content:
        raise HTTPException(status_code=404, detail="Content not found")

    try:
        content = await ContentService.unpublish_content(
            db=db, content=content, user=current_user, reason=unpublish_data.reason
        )
        return content
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/{content_id}/versions", response_model=List[ContentVersionResponse])
async def get_content_versions(
    content_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(PermissionChecker("CONTENT_VIEW_DRAFT")),
):
    """
    Get content version history.

    Requires: CONTENT_VIEW_DRAFT permission
    """
    from app.cms.models import ContentVersion

    exists = await db.execute(select(Content.id).where(Content.id == content_id))
    if exists.scalar_one_or_none() is None:
        raise HTTPException(status_code=404, detail="Content not found")
    # Query versions directly: lazy-loading content.versions in an async session raises
    # "greenlet_spawn has not been called" (500).
    result = await db.execute(
        select(ContentVersion)
        .where(ContentVersion.content_id == content_id)
        .order_by(ContentVersion.version.desc())
    )
    return result.scalars().all()


@router.post("/{content_id}/rollback/{version}", response_model=ContentResponse)
async def rollback_content(
    content_id: int,
    version: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(PermissionChecker("CONTENT_ROLLBACK")),
):
    """
    Rollback content to previous version.

    Requires: CONTENT_ROLLBACK permission
    """
    stmt = select(Content).where(Content.id == content_id)
    result = await db.execute(stmt)
    content = result.scalar_one_or_none()
    if not content:
        raise HTTPException(status_code=404, detail="Content not found")

    try:
        content = await ContentService.rollback_to_version(
            db=db, content=content, version_number=version, user=current_user
        )
        return content
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/{content_id}/click")
async def record_click(
    content_id: int,
    db: AsyncSession = Depends(get_session),
):
    """Record content click and redirect to target URL."""
    stmt = select(Content).where(Content.id == content_id)
    result = await db.execute(stmt)
    content = result.scalar_one_or_none()
    if not content:
        raise HTTPException(status_code=404, detail="Content not found")

    # Increment click count
    await ContentService.track_click(db=db, content_id=content_id)

    # Get target URL from extra_metadata
    target_url = "/"
    if content.extra_metadata and isinstance(content.extra_metadata, dict):
        target_url = content.extra_metadata.get("target_url", "/")

    return RedirectResponse(url=target_url)
