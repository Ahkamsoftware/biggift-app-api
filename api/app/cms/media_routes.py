"""
Media API Routes
"""

from typing import List
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.db import get_session
from app.auth.dependencies import get_current_user
from app.rbac.dependencies import require_permission
from app.users.models import User
from app.cms.models import Media
from app.cms.schemas import MediaResponse, ContentMediaAttach
from app.cms.media_service import MediaService


router = APIRouter(prefix="/media", tags=["ADMIN - CMS MEDIA"])


@router.post(
    "/upload", response_model=MediaResponse, status_code=status.HTTP_201_CREATED
)
@require_permission("MEDIA_UPLOAD")
async def upload_media(
    file: UploadFile = File(...),
    alt_text: str = Form(None),
    caption: str = Form(None),
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Upload media file.

    Requires: MEDIA_UPLOAD permission
    """
    try:
        # Read file data
        file_data = await file.read()

        # Upload media
        media = await MediaService.upload_media(
            db=db,
            file_data=file_data,
            filename=str(file.filename or "unknown"),
            mime_type=str(file.content_type or "application/octet-stream"),
            user=current_user,
            alt_text=alt_text,
            caption=caption,
        )

        return media
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/", response_model=List[MediaResponse])
@require_permission("MEDIA_VIEW")
async def list_media(
    limit: int = 50,
    offset: int = 0,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    List media library.

    Requires: MEDIA_VIEW permission
    """
    stmt = select(Media).order_by(Media.created_at.desc()).limit(limit).offset(offset)
    result = await db.execute(stmt)
    media = result.scalars().all()
    return media


@router.get("/{media_id}", response_model=MediaResponse)
@require_permission("MEDIA_VIEW")
async def get_media(
    media_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Get media by ID.

    Requires: MEDIA_VIEW permission
    """
    stmt = select(Media).where(Media.id == media_id)
    result = await db.execute(stmt)
    media = result.scalar_one_or_none()
    if not media:
        raise HTTPException(status_code=404, detail="Media not found")

    return media


@router.delete("/{media_id}", status_code=status.HTTP_204_NO_CONTENT)
@require_permission("MEDIA_DELETE")
async def delete_media(
    media_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Delete media (soft delete with reference checks).

    Requires: MEDIA_DELETE permission
    """
    stmt = select(Media).where(Media.id == media_id)
    result = await db.execute(stmt)
    media = result.scalar_one_or_none()
    if not media:
        raise HTTPException(status_code=404, detail="Media not found")

    try:
        await MediaService.delete_media(db=db, media=media, user=current_user)
        return None
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/attach", status_code=status.HTTP_201_CREATED)
@require_permission("CONTENT_UPDATE")
async def attach_media_to_content(
    attach_data: ContentMediaAttach,
    content_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Attach media to content.

    Requires: CONTENT_UPDATE permission
    """
    try:
        association = await MediaService.attach_media_to_content(
            db=db,
            content_id=content_id,
            media_id=attach_data.media_id,
            role=attach_data.role,
            display_order=attach_data.display_order,
        )
        return {"message": "Media attached successfully", "id": association.id}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
