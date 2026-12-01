"""
Deprecated Product Endpoints
============================

NOTICE: These endpoints are DEPRECATED and will be removed on December 31, 2026.

Product management has been migrated to admin-only operations. Vendors no longer
create or manage products directly through their own API.

All vendor product operations should now be performed by platform administrators
using the /api/v1/admin/products endpoints.

For migration guidance, see: docs/API_MIGRATION_GUIDE_V1.md
"""

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List

from app.core.db import get_session
from app.auth.dependencies import get_current_active_user
from app.core.tenant_context import require_tenant_context, TenantContext
from app.users.models import User
from app.products.schemas import ProductRead, ProductCreateRequest

router = APIRouter()


@router.get("/vendor/inventory", response_model=List[ProductRead], deprecated=True)
async def get_vendor_inventory(
    request: Request,
    current_user: User = Depends(get_current_active_user),
    tenant: TenantContext = Depends(require_tenant_context),
    db: AsyncSession = Depends(get_session),
):
    """
    DEPRECATED: Fetch all products owned by the authenticated vendor.
    
    This endpoint is deprecated and will be removed on December 31, 2026.
    Product management is now admin-only. Please contact an administrator
    to manage your products.
    
    **Migration Path:**
    - Contact platform administrators for product management
    - Use admin dashboard for product operations
    - API access is restricted to platform admins only
    """
    raise HTTPException(
        status_code=status.HTTP_410_GONE,
        detail="This endpoint is deprecated. Product management is now admin-only. Please contact an administrator."
    )


@router.post(
    "/vendor/products",
    response_model=ProductRead,
    status_code=status.HTTP_201_CREATED,
    deprecated=True,
)
async def vendor_create_product(
    product_data: ProductCreateRequest,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    tenant: TenantContext = Depends(require_tenant_context),
    db: AsyncSession = Depends(get_session),
):
    """
    DEPRECATED: Vendor-specific product draft creation.
    
    This endpoint is deprecated and will be removed on December 31, 2026.
    Product management is now admin-only.
    
    **Migration Path:**
    - Use: POST /api/v1/admin/products
    - Authentication: Admin bearer token required
    - Vendor assignment: Explicitly set vendor_id in request body
    """
    raise HTTPException(
        status_code=status.HTTP_410_GONE,
        detail="This endpoint is deprecated. Product management is now admin-only. Please contact an administrator."
    )


@router.post("/vendor/submit/{product_id}", deprecated=True)
async def submit_to_admin(
    product_id: int,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    tenant: TenantContext = Depends(require_tenant_context),
    db: AsyncSession = Depends(get_session),
):
    """
    DEPRECATED: Submit a draft vendor product for platform approval.
    
    This endpoint is deprecated and will be removed on December 31, 2026.
    Product approval workflow is now admin-only.
    
    **Migration Path:**
    - Products are auto-submitted for approval on creation
    - Admins approve via: POST /api/v1/admin/approve/{product_id}
    """
    raise HTTPException(
        status_code=status.HTTP_410_GONE,
        detail="This endpoint is deprecated. Product management is now admin-only."
    )
