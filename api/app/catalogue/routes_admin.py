from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Query
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List, Optional

from app.core.db import get_session
from app.auth.dependencies import get_current_active_user
from app.rbac.dependencies import PermissionChecker
from app.core.permissions import (
    CATALOGUE_CREATE,
    CATALOGUE_READ,
    CATALOGUE_UPDATE,
    CATALOGUE_DELETE,
    CATALOGUE_PUBLISH,
)
from app.catalogue.schemas import (
    CatalogueCreate, 
    CatalogueUpdate, 
    CatalogueRead, 
    CatalogueCategoryCreate,
    CatalogueCategoryRead,
    BulkDeleteRequest,
    BulkStatusUpdateRequest
)
from app.catalogue.service import CatalogueService
from app.catalogue.enums import CatalogueStatus
from app.core.pagination import PaginatedParams, PaginatedResponse
from app.core.media_service import MediaUploadService


router = APIRouter(prefix="/catalogue", tags=["ADMIN - CATALOGUES"])


@router.get(
    "/",
    response_model=PaginatedResponse[CatalogueRead],
    dependencies=[Depends(PermissionChecker(CATALOGUE_READ))],
)
async def list_admin_catalogues(
    category_id: Optional[int] = Query(None),
    is_featured: Optional[bool] = Query(None),
    status: Optional[CatalogueStatus] = Query(None),
    params: PaginatedParams = Depends(),
    db: AsyncSession = Depends(get_session),
):
    """
    Paginated admin catalogue list with full filtering and search.
    Requires CATALOGUE_READ permission.
    """
    result = await CatalogueService.get_catalogues(
        db=db,
        params=params,
        category_id=category_id,
        is_featured=is_featured,
        status_filter=status
    )
    return result


@router.post(
    "/",
    response_model=CatalogueRead,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(PermissionChecker(CATALOGUE_CREATE))],
)
async def create_catalogue(
    catalogue_in: CatalogueCreate,
    db: AsyncSession = Depends(get_session),
):
    """
    Create a new digital catalogue.
    Requires CATALOGUE_CREATE permission.
    """
    return await CatalogueService.create_catalogue(db, catalogue_in)


# Bulk routes must be declared before /{id} routes, or "bulk" is parsed as an id (422).
@router.delete("/bulk", status_code=status.HTTP_200_OK)
async def bulk_delete_catalogues(
    request: BulkDeleteRequest,
    db: AsyncSession = Depends(get_session),
    current_user = Depends(get_current_active_user),
    _ = Depends(PermissionChecker(CATALOGUE_DELETE))
):
    """Bulk delete catalogues."""
    count = await CatalogueService.bulk_delete_catalogues(db, request.ids)
    return {"message": f"Successfully deleted {count} catalogues.", "count": count}


@router.patch("/bulk-status", status_code=status.HTTP_200_OK)
async def bulk_status_update(
    request: BulkStatusUpdateRequest,
    db: AsyncSession = Depends(get_session),
    current_user = Depends(get_current_active_user),
    _ = Depends(PermissionChecker(CATALOGUE_UPDATE))
):
    """Bulk update catalogues status."""
    count = await CatalogueService.bulk_update_status(
        db, request.ids, request.status
    )
    return {"message": f"Successfully updated {count} catalogues.", "count": count}

# --- Catalogue Categories ---


@router.patch(
    "/{catalogue_id}",
    response_model=CatalogueRead,
    dependencies=[Depends(PermissionChecker(CATALOGUE_UPDATE))],
)
async def update_catalogue(
    catalogue_id: int,
    catalogue_in: CatalogueUpdate,
    db: AsyncSession = Depends(get_session),
):
    """
    Update catalogue metadata or theme associations.
    Requires CATALOGUE_UPDATE permission.
    """
    return await CatalogueService.update_catalogue(db, catalogue_id, catalogue_in)


@router.delete(
    "/{catalogue_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(PermissionChecker(CATALOGUE_DELETE))],
)
async def delete_catalogue(
    catalogue_id: int,
    db: AsyncSession = Depends(get_session),
):
    """
    Delete a catalogue permanently.
    Requires CATALOGUE_DELETE permission.
    """
    success = await CatalogueService.delete_catalogue(db, catalogue_id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Catalogue not found"
        )
    return None


@router.post(
    "/{catalogue_id}/upload-pdf",
    response_model=CatalogueRead,
    dependencies=[Depends(PermissionChecker(CATALOGUE_UPDATE))],
)
async def upload_pdf(
    catalogue_id: int,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_session),
):
    """
    Upload and attach a PDF document to the catalogue.
    Requires CATALOGUE_UPDATE permission.
    """
    # 1. Fetch catalogue
    catalogue = await CatalogueService.get_catalogue_by_id(db, catalogue_id)
    if not catalogue:
        raise HTTPException(status_code=404, detail="Catalogue not found")
        
    # 2. Upload to Cloudinary
    upload_result = await MediaUploadService.upload_catalogue_pdf(file, catalogue_id)
    
    # 3. Update DB
    return await CatalogueService.update_file_urls(
        db, 
        catalogue_id, 
        file_url=upload_result["url"], 
        file_public_id=upload_result["public_id"]
    )


@router.post(
    "/{catalogue_id}/upload-thumbnail",
    response_model=CatalogueRead,
    dependencies=[Depends(PermissionChecker(CATALOGUE_UPDATE))],
)
async def upload_thumbnail(
    catalogue_id: int,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_session),
):
    """
    Upload and attach a thumbnail image (400x260) to the catalogue.
    Requires CATALOGUE_UPDATE permission.
    """
    # 1. Fetch catalogue
    catalogue = await CatalogueService.get_catalogue_by_id(db, catalogue_id)
    if not catalogue:
        raise HTTPException(status_code=404, detail="Catalogue not found")
        
    # 2. Upload to Cloudinary
    upload_result = await MediaUploadService.upload_catalogue_thumbnail(file, catalogue_id)
    
    # 3. Update DB
    return await CatalogueService.update_file_urls(
        db, 
        catalogue_id, 
        thumbnail_url=upload_result["url"], 
        thumbnail_public_id=upload_result["public_id"]
    )


@router.get("/categories", response_model=List[CatalogueCategoryRead])
async def list_catalogue_categories(
    db: AsyncSession = Depends(get_session),
    current_user = Depends(get_current_active_user),
    _ = Depends(PermissionChecker(CATALOGUE_READ))
):
    """List all catalogue categories."""
    return await CatalogueService.get_categories(db)

@router.post("/categories", response_model=CatalogueCategoryRead, status_code=status.HTTP_201_CREATED)
async def create_catalogue_category(
    category_in: CatalogueCategoryCreate,
    db: AsyncSession = Depends(get_session),
    current_user = Depends(get_current_active_user),
    _ = Depends(PermissionChecker(CATALOGUE_CREATE))
):
    """Create a new catalogue category."""
    return await CatalogueService.create_category(db, category_in)
