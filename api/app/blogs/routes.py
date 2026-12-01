"""
Blog Admin Routes

Multi-step CRUD endpoints for blog management by administrators.
"""

from app.auth.dependencies import get_current_user
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, status, File, UploadFile, Form
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.core.permissions import (
    BLOG_CREATE,
    BLOG_READ,
    BLOG_UPDATE,
    BLOG_DELETE,
    BLOG_PUBLISH,
    BLOG_VIEW_ADMIN,
)
from app.rbac.dependencies import PermissionChecker
from app.blogs.service import BlogService
from app.blogs.enums import BlogStatus, BlogTargetPage
from app.blogs.schemas import (
    BlogCreateStep1,
    BlogUpdateStep1,
    BlogUpdateStep2,
    BlogUpdateStep3,
    BlogResponseStep1,
    BlogResponseFull,
    BlogPaginationResponse,
    BulkDeleteRequest,
    BulkStatusUpdateRequest,
)
from app.core.pagination import PaginatedParams

router = APIRouter(
    prefix="/blogs", tags=["Blog Management"], dependencies=[Depends(get_current_user)]
)


@router.post(
    "/step-1",
    response_model=BlogResponseStep1,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(PermissionChecker(BLOG_CREATE))],
)
async def create_blog_step_1(
    data: BlogCreateStep1,
    db: AsyncSession = Depends(get_session),
    current_user=Depends(get_current_user),
):
    """Step 1: Create a new blog draft with title and content structure (Values stripped in response)."""
    return await BlogService.create_step_1(db, data, current_user.id)


@router.put(
    "/{blog_id}/step-1",
    response_model=BlogResponseStep1,
    dependencies=[Depends(PermissionChecker(BLOG_UPDATE))],
)
async def update_blog_step_1(
    blog_id: int,
    data: BlogUpdateStep1,
    db: AsyncSession = Depends(get_session),
    current_user=Depends(get_current_user),
):
    """Autosave for Step 1: Update initial draft fields."""
    return await BlogService.update_step_1(db, blog_id, data, current_user.id)


@router.put(
    "/{blog_id}/step-2",
    response_model=BlogResponseFull,
    dependencies=[Depends(PermissionChecker(BLOG_UPDATE))],
)
async def update_blog_step_2(
    blog_id: int,
    desktop_image: Optional[UploadFile] = File(None),
    mobile_image: Optional[UploadFile] = File(None),
    thumbnail_image: Optional[UploadFile] = File(None),
    db: AsyncSession = Depends(get_session),
    current_user=Depends(get_current_user),
):
    """
    Step 2: Media Upload.
    Uploads Desktop Banner, Mobile Banner, and Thumbnail to Cloudinary.
    """
    from app.core.media_service import MediaUploadService
    
    if not any([desktop_image, mobile_image, thumbnail_image]):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="At least one image field must be provided."
        )

    # 1. Get existing blog to maintain refs if needed
    blog = await BlogService.get_blog_by_id(db, blog_id)
    if not blog:
        raise HTTPException(status_code=404, detail="Blog not found.")

    desktop_url = blog.desktop_image_url
    mobile_url = blog.mobile_image_url
    thumb_url = blog.thumbnail_url

    # 2. Upload new images
    if desktop_image:
        res = await MediaUploadService.upload_blog_banner(desktop_image, blog_id, is_mobile=False)
        desktop_url = res["url"]
    
    if mobile_image:
        res = await MediaUploadService.upload_blog_banner(mobile_image, blog_id, is_mobile=True)
        mobile_url = res["url"]

    if thumbnail_image:
        res = await MediaUploadService.upload_blog_thumbnail(thumbnail_image, blog_id)
        thumb_url = res["url"]

    # 3. Update via Service
    update_data = BlogUpdateStep2(
        desktop_image_url=desktop_url,
        mobile_image_url=mobile_url,
        thumbnail_url=thumb_url
    )
    return await BlogService.update_step_2(db, blog_id, update_data, current_user.id)


@router.put(
    "/{blog_id}/step-3",
    response_model=BlogResponseFull,
    dependencies=[Depends(PermissionChecker(BLOG_PUBLISH))],
)
async def update_blog_step_3(
    blog_id: int,
    data: BlogUpdateStep3,
    db: AsyncSession = Depends(get_session),
    current_user=Depends(get_current_user),
):
    """Step 3: Schedule and optionally activate the blog content."""
    return await BlogService.update_step_3(db, blog_id, data, current_user.id)


@router.get(
    "/",
    response_model=BlogPaginationResponse,
    dependencies=[Depends(PermissionChecker(BLOG_VIEW_ADMIN))],
)
async def list_blogs_admin(
    params: PaginatedParams = Depends(),
    target_page: Optional[BlogTargetPage] = None,
    status_filter: Optional[BlogStatus] = None,
    db: AsyncSession = Depends(get_session),
):
    """List all blogs for administrative management with full filters."""
    return await BlogService.list_blogs_admin(db, params, target_page, status_filter)


@router.get(
    "/{blog_id}",
    response_model=BlogResponseFull,
    dependencies=[Depends(PermissionChecker(BLOG_VIEW_ADMIN))],
)
async def get_blog_admin(blog_id: int, db: AsyncSession = Depends(get_session)):
    """Get full blog details for administration."""
    blog = await BlogService.get_blog_by_id(db, blog_id)
    if not blog:
        raise HTTPException(status_code=404, detail="Blog not found.")
    return blog


@router.delete(
    "/bulk",
    status_code=status.HTTP_200_OK,
    dependencies=[Depends(PermissionChecker(BLOG_DELETE))],
)
async def bulk_delete_blogs(
    request: BulkDeleteRequest,
    db: AsyncSession = Depends(get_session),
    current_user=Depends(get_current_user),
):
    """Bulk delete multiple blog records."""
    count = await BlogService.bulk_delete_blogs(db, request.ids, current_user.id)
    return {"message": f"Successfully deleted {count} blogs.", "count": count}


@router.patch(
    "/bulk-status",
    status_code=status.HTTP_200_OK,
    dependencies=[Depends(PermissionChecker(BLOG_UPDATE))],
)
async def bulk_status_update(
    request: BulkStatusUpdateRequest,
    db: AsyncSession = Depends(get_session),
    current_user=Depends(get_current_user),
):
    """Bulk update visibility status for multiple blogs."""
    count = await BlogService.bulk_update_status(
        db, request.ids, request.is_active, current_user.id
    )
    return {"message": f"Successfully updated {count} blogs.", "count": count}


@router.delete(
    "/{blog_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(PermissionChecker(BLOG_DELETE))],
)
async def delete_blog(
    blog_id: int,
    db: AsyncSession = Depends(get_session),
    current_user=Depends(get_current_user),
):
    """Soft delete a single blog by ID."""
    success = await BlogService.bulk_delete_blogs(db, [blog_id], current_user.id)
    if not success:
        raise HTTPException(status_code=404, detail="Blog not found.")
    return None
