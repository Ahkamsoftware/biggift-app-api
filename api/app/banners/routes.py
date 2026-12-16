"""
Banner Admin Routes

Multi-step CRUD for banner management with RBAC enforcement.
"""

from typing import Optional
from fastapi import APIRouter, Depends, UploadFile, File, status, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.auth.dependencies import get_current_user
from app.rbac.dependencies import PermissionChecker
from app.core import permissions
from app.core.media_service import MediaUploadService
from app.banners.service import BannerService
from app.banners.enums import BannerStatus, TargetPage
from app.banners.schemas import (
    BannerCreateStep1, 
    BannerUpdateStep1, 
    BannerUpdateStep2, 
    BannerUpdateStep3, 
    BannerResponse,
    BannerPaginationResponse,
    BulkDeleteRequest,
    BulkStatusUpdateRequest
)
from app.core.pagination import PaginatedParams

router = APIRouter(prefix="/banners", tags=["Admin Banners"])  # mounted under /admin


@router.post("/step-1", response_model=BannerResponse, status_code=status.HTTP_201_CREATED)
async def create_banner_step_1(
    data: BannerCreateStep1,
    db: AsyncSession = Depends(get_session),
    current_user = Depends(get_current_user),
    _ = Depends(PermissionChecker(permissions.BANNER_CREATE))
):
    """Step 1: Create a new banner draft with content and targeting."""
    return await BannerService.create_step_1(db, data, current_user.id)


@router.put("/{id}/step-1", response_model=BannerResponse)
async def update_banner_step_1(
    id: int,
    data: BannerUpdateStep1,
    db: AsyncSession = Depends(get_session),
    current_user = Depends(get_current_user),
    _ = Depends(PermissionChecker(permissions.BANNER_UPDATE))
):
    """Step 1 Autosave: Update content and targeting for an existing banner."""
    return await BannerService.update_step_1(db, id, data, current_user.id)


@router.put("/{id}/step-2", response_model=BannerResponse)
async def update_banner_step_2(
    id: int,
    desktop_image: Optional[UploadFile] = File(None),
    mobile_image: Optional[UploadFile] = File(None),
    db: AsyncSession = Depends(get_session),
    current_user = Depends(get_current_user),
    _ = Depends(PermissionChecker(permissions.BANNER_UPDATE))
):
    """
    Step 2: Media Upload.
    Uploads images to Cloudinary and updates banner media URLs.
    """
    if not desktop_image and not mobile_image:
        raise HTTPException(status_code=400, detail="At least one image is required for Step 2.")
    
    desktop_url = None
    mobile_url = None
    
    # 1. Fetch existing banner to keep existing URLs if not updated
    banner = await BannerService.get_banner_by_id(db, id)
    if not banner:
        raise HTTPException(status_code=404, detail="Banner not found.")
    
    # 2. Upload new images
    if desktop_image:
        res = await MediaUploadService.upload_banner_image(desktop_image, id, is_mobile=False)
        desktop_url = res["url"]
    else:
        desktop_url = banner.desktop_image_url
        
    if mobile_image:
        res = await MediaUploadService.upload_banner_image(mobile_image, id, is_mobile=True)
        mobile_url = res["url"]
    else:
        mobile_url = banner.mobile_image_url

    # 3. Update Service
    update_data = BannerUpdateStep2(
        desktop_image_url=desktop_url or "", 
        mobile_image_url=mobile_url or ""
    )
    return await BannerService.update_step_2(db, id, update_data, current_user.id)


@router.put("/{id}/step-3", response_model=BannerResponse)
async def update_banner_step_3(
    id: int,
    data: BannerUpdateStep3,
    db: AsyncSession = Depends(get_session),
    current_user = Depends(get_current_user),
    _ = Depends(PermissionChecker(permissions.BANNER_UPDATE))
):
    """Step 3: Schedule & Activation. Finalizes and optionally activates the banner."""
    return await BannerService.update_step_3(db, id, data, current_user.id)


@router.get("/", response_model=BannerPaginationResponse)
async def list_banners_admin(
    params: PaginatedParams = Depends(),
    target_page: Optional[TargetPage] = None,
    status_filter: Optional[BannerStatus] = None,
    db: AsyncSession = Depends(get_session),
    _ = Depends(PermissionChecker(permissions.BANNER_VIEW_ADMIN))
):
    """List all banners for admin with filtering and pagination."""
    return await BannerService.list_banners_admin(db, params, target_page, status_filter)


@router.get("/{id}", response_model=BannerResponse)
async def get_banner_admin(
    id: int,
    db: AsyncSession = Depends(get_session),
    _ = Depends(PermissionChecker(permissions.BANNER_READ))
):
    """Get banner details."""
    banner = await BannerService.get_banner_by_id(db, id)
    if not banner:
        raise HTTPException(status_code=404, detail="Banner not found.")
    return banner


@router.delete("/bulk", status_code=status.HTTP_200_OK)
async def bulk_delete_banners(
    data: BulkDeleteRequest,
    db: AsyncSession = Depends(get_session),
    current_user = Depends(get_current_user),
    _ = Depends(PermissionChecker(permissions.BANNER_DELETE))
):
    """Bulk soft delete banners."""
    count = await BannerService.bulk_delete_banners(db, data.ids, current_user.id)
    return {"deleted_count": count}


@router.patch("/bulk-status", status_code=status.HTTP_200_OK)
async def bulk_update_banner_status(
    data: BulkStatusUpdateRequest,
    db: AsyncSession = Depends(get_session),
    current_user = Depends(get_current_user),
    _ = Depends(PermissionChecker(permissions.BANNER_UPDATE))
):
    """Bulk update banner activation status."""
    count = await BannerService.bulk_update_status(db, data.ids, data.is_active, current_user.id)
    return {"updated_count": count}


@router.delete("/{id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_banner_admin(
    id: int,
    db: AsyncSession = Depends(get_session),
    current_user = Depends(get_current_user),
    _ = Depends(PermissionChecker(permissions.BANNER_DELETE))
):
    """Soft delete a banner."""
    success = await BannerService.soft_delete_banner(db, id, current_user.id)
    if not success:
        raise HTTPException(status_code=404, detail="Banner not found.")
    return None
