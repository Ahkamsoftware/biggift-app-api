from fastapi import APIRouter, Depends, Query, status, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Literal, Optional

from app.core.db import get_session
from app.auth.dependencies import get_current_user
from app.rbac.dependencies import PermissionChecker
from app.users.models import User
from app.vendors.brandstore_schemas import BrandStoreListResponse, BrandStoreMetaResponse
from app.vendors.brandstore_service import BrandStoreService

router = APIRouter(prefix="/brandstore", tags=["Admin: Brand Store"])

@router.get(
    "/meta",
    dependencies=[Depends(PermissionChecker("client.view"))],
)
async def get_brand_store_meta(
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Get meta counts for brand stores (pending and active).
    """
    return await BrandStoreService.get_brand_store_meta(db)


@router.get(
    "",
    response_model=BrandStoreListResponse,
    dependencies=[Depends(PermissionChecker("client.view"))],
)
async def get_brand_store_list(
    tab: Literal["pending", "active"] = Query("pending"),
    search: Optional[str] = Query(None, description="Search by company name or email"),
    status: Optional[str] = Query(None, description="Filter by vendor status"),
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Get paginated list of brand store requests or active clients.
    
    Tab 'pending' returns incoming leads/applications.
    Tab 'active' returns approved business clients with metrics.
    """
    total, items = await BrandStoreService.get_brand_store_list(
        db=db,
        tab=tab,
        search=search,
        status_filter=status,
        page=page,
        size=size,
    )
    
    return {
        "tab": tab,
        "total": total,
        "items": items
    }

@router.delete(
    "/{store_id}",
    status_code=status.HTTP_200_OK,
    dependencies=[Depends(PermissionChecker("client.delete"))],
)
async def delete_brand_store(
    store_id: str,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Soft-delete a brand store (Vendor) by changing its status to ARCHIVED.
    Accepts either integer ID or business_id (e.g. V-1).
    """
    success = await BrandStoreService.delete_brand_store(db, store_id)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Brand store with id {store_id} not found."
        )
    return {"message": "Brand store deleted successfully"}

@router.get(
    "/meta",
    response_model=BrandStoreMetaResponse,
    dependencies=[Depends(PermissionChecker("client.view"))],
)
async def get_brand_store_meta(
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Get meta counts for pending and active brand stores.
    """
    return await BrandStoreService.get_brand_store_meta(db)
