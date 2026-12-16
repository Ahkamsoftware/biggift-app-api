from typing import Optional, List
from fastapi import APIRouter, Depends, Query, UploadFile, File, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.auth.dependencies import get_current_user
from app.rbac.dependencies import PermissionChecker
from app.core import permissions
from app.core.media_service import MediaUploadService
from app.casestudies.service import CaseStudyService
from app.casestudies.schemas import (
    CaseStudyCreate, 
    CaseStudyUpdate, 
    CaseStudyResponse, 
    CaseStudyStatus,
    CaseStudyPaginationResponse,
    BulkDeleteRequest,
    BulkStatusUpdateRequest
)
from app.core.pagination import PaginatedParams

router = APIRouter(prefix="/case-studies", tags=["Admin Case Studies"])  # mounted under /admin


@router.post("/", response_model=CaseStudyResponse, status_code=status.HTTP_201_CREATED)
async def create_case_study(
    data: CaseStudyCreate,
    db: AsyncSession = Depends(get_session),
    current_user = Depends(get_current_user),
    _ = Depends(PermissionChecker(permissions.CASESTUDY_CREATE))
):
    """Create a new Case Study. Requires CASESTUDY:CREATE permission."""
    return await CaseStudyService.create_case_study(db, data, current_user.id)


@router.get("/", response_model=CaseStudyPaginationResponse)
async def list_admin_case_studies(
    params: PaginatedParams = Depends(),
    industry: Optional[str] = None,
    is_featured: Optional[bool] = None,
    status_filter: Optional[CaseStudyStatus] = None,
    db: AsyncSession = Depends(get_session),
    _ = Depends(PermissionChecker(permissions.CASESTUDY_VIEW_ADMIN))
):
    """List all case studies for admin with filters. Requires CASESTUDY:VIEW_ADMIN."""
    return await CaseStudyService.get_case_studies(
        db, params, industry, is_featured, status_filter, include_deleted=True
    )


# Bulk routes must be declared before /{id} routes, or "bulk" is parsed as an id (422).
@router.delete("/bulk", status_code=status.HTTP_200_OK)
async def bulk_delete_case_studies(
    request: BulkDeleteRequest,
    db: AsyncSession = Depends(get_session),
    current_user = Depends(get_current_user),
    _ = Depends(PermissionChecker(permissions.CASESTUDY_DELETE))
):
    """Bulk delete case studies."""
    count = await CaseStudyService.bulk_delete_case_studies(db, request.ids, current_user.id)
    return {"message": f"Successfully deleted {count} case studies.", "count": count}


@router.patch("/bulk-status", status_code=status.HTTP_200_OK)
async def bulk_status_update(
    request: BulkStatusUpdateRequest,
    db: AsyncSession = Depends(get_session),
    current_user = Depends(get_current_user),
    _ = Depends(PermissionChecker(permissions.CASESTUDY_UPDATE))
):
    """Bulk update case studies status."""
    count = await CaseStudyService.bulk_update_status(
        db, request.ids, request.status, current_user.id
    )
    return {"message": f"Successfully updated {count} case studies.", "count": count}


@router.get("/{id}", response_model=CaseStudyResponse)
async def get_case_study_admin(
    id: int,
    db: AsyncSession = Depends(get_session),
    _ = Depends(PermissionChecker(permissions.CASESTUDY_READ))
):
    """Get case study details for admin."""
    study = await CaseStudyService.get_case_study_by_id(db, id)
    if not study:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Case study not found.")
    return study


@router.patch("/{id}", response_model=CaseStudyResponse)
async def update_case_study(
    id: int,
    data: CaseStudyUpdate,
    db: AsyncSession = Depends(get_session),
    current_user = Depends(get_current_user),
    _ = Depends(PermissionChecker(permissions.CASESTUDY_UPDATE))
):
    """Update an existing Case Study. Requires CASESTUDY:UPDATE."""
    return await CaseStudyService.update_case_study(db, id, data, current_user.id)


@router.delete("/{id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_case_study(
    id: int,
    db: AsyncSession = Depends(get_session),
    _ = Depends(PermissionChecker(permissions.CASESTUDY_DELETE))
):
    """Soft delete a Case Study. Requires CASESTUDY:DELETE."""
    success = await CaseStudyService.soft_delete_case_study(db, id)
    if not success:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Case study not found.")
    return None


@router.post("/{id}/upload-media", response_model=CaseStudyResponse)
async def upload_case_study_media(
    id: int,
    desktop_banner: Optional[UploadFile] = File(None),
    mobile_banner: Optional[UploadFile] = File(None),
    thumbnail: Optional[UploadFile] = File(None),
    db: AsyncSession = Depends(get_session),
    _ = Depends(PermissionChecker(permissions.CASESTUDY_UPDATE))
):
    """Upload banners and thumbnail for a Case Study. Requires CASESTUDY:UPDATE."""
    desktop_url = None
    mobile_url = None
    thumb_url = None
    
    if desktop_banner:
        res = await MediaUploadService.upload_casestudy_banner(desktop_banner, id, is_mobile=False)
        desktop_url = res["url"]
        
    if mobile_banner:
        res = await MediaUploadService.upload_casestudy_banner(mobile_banner, id, is_mobile=True)
        mobile_url = res["url"]
        
    if thumbnail:
        res = await MediaUploadService.upload_casestudy_thumbnail(thumbnail, id)
        thumb_url = res["url"]
        
    study = await CaseStudyService.update_media_urls(
        db, id, desktop_url, mobile_url, thumb_url
    )
    return study
