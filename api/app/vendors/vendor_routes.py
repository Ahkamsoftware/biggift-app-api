"""
Vendor Self-Service API Endpoints for BigWish Platform

Provides REST API for vendor self-management including:
- Vendor info viewing and updates
- Vendor statistics
- Product curation
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.core.tenant_context import (
    TenantContext,
    require_tenant_context,
    require_active_vendor,
)
from app.vendors.services import vendor_service, VendorService, get_vendor_service
from app.vendors.curation_service import curation_service
from app.vendors.schemas import (
    VendorResponseSchema,
    VendorSelfUpdateSchema,
    VendorStatsResponseSchema,
    ProductCurationCreateSchema,
)
from app.profiles.services import profile_service
from app.profiles.schemas import VendorProfileResponse
from app.users.models import User
from app.users.enums import UserType
from app.auth.dependencies import get_current_active_user

router = APIRouter(tags=["VENDOR - PROFILE"])

def _require_vendor_admin(tenant_context: TenantContext) -> None:
    """Employees share the client's tenant context; only the client admin may change the store."""
    if tenant_context.user_type != UserType.VENDOR_ADMIN:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only client admins can do this.")



# ============================================================================
# VENDOR SELF-SERVICE ENDPOINTS
# ============================================================================


@router.get(
    "/me/info", response_model=VendorResponseSchema, summary="Get my vendor info"
)
async def get_my_vendor_info(
    tenant_context: TenantContext = Depends(require_tenant_context),
    db: AsyncSession = Depends(get_session),
    service: VendorService = Depends(get_vendor_service),
):
    """
    Get current vendor's information.

    **Permissions**: VENDOR_ADMIN, VENDOR_EMPLOYEE

    This endpoint allows vendor users to view their own vendor's details.
    Vendor ID is securely derived from authenticated user's profile.
    """
    vendor = await service.get_vendor(db, tenant_context.vendor_id)

    if not vendor:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Vendor not found"
        )

    return vendor


@router.get(
    "/me/profile", response_model=VendorProfileResponse, summary="Get my vendor admin profile"
)
async def get_my_vendor_admin_profile(
    tenant_context: TenantContext = Depends(require_tenant_context),
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_active_user),
):
    """
    Get current vendor admin's profile information.

    **Permissions**: VENDOR_ADMIN
    """
    if tenant_context.user_type != UserType.VENDOR_ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only vendor admins can access this profile endpoint.",
        )
        
    profile = await profile_service.get_profile(current_user, db)
    return VendorProfileResponse.model_validate(profile)


@router.patch(
    "/me", response_model=VendorResponseSchema, summary="Update my vendor info"
)
async def update_my_vendor_info(
    schema: VendorSelfUpdateSchema,
    tenant_context: TenantContext = Depends(require_active_vendor),
    db: AsyncSession = Depends(get_session),
    service: VendorService = Depends(get_vendor_service),
):
    """
    Update current vendor's information (self-service).

    **Permissions**: VENDOR_ADMIN only

    Allows updating business address, logo, and contact phone.
    """
    # Enforce VENDOR_ADMIN role check (simple check for now, could use RBAC)
    if tenant_context.user_type != UserType.VENDOR_ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only vendor admins can update vendor information.",
        )

    updates = schema.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="No updates provided"
        )

    vendor = await service.update_vendor(db, tenant_context.vendor_id, **updates)

    if not vendor:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Vendor not found"
        )

    return vendor


@router.get(
    "/me/stats",
    response_model=VendorStatsResponseSchema,
    summary="Get my vendor statistics",
)
async def get_my_vendor_stats(
    tenant_context: TenantContext = Depends(require_tenant_context),
    db: AsyncSession = Depends(get_session),
    service: VendorService = Depends(get_vendor_service),
):
    """
    Get current vendor's statistics.

    **Permissions**: VENDOR_ADMIN only

    Returns statistics for the authenticated vendor including user counts.
    """
    _require_vendor_admin(tenant_context)  # wallet and spend figures are for the client admin
    stats = await service.get_vendor_stats(db, tenant_context.vendor_id)
    return VendorStatsResponseSchema(**stats)


# ============================================================================
# PRODUCT CURATION ENDPOINTS
# ============================================================================


@router.post(
    "/me/curation", status_code=status.HTTP_201_CREATED, summary="Add curated products"
)
async def add_curated_products(
    curation_data: ProductCurationCreateSchema,
    tenant_context: TenantContext = Depends(require_active_vendor),
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_active_user),
):
    """
    Add products to current vendor's curated list.

    **Permissions**: VENDOR_ADMIN only (enforced by tenant_context)
    **Requires**: Vendor must be ACTIVE (suspended vendors blocked)

    Curated products are the product catalog visible to the vendor's employees.
    """
    _require_vendor_admin(tenant_context)
    try:
        return await curation_service.curate_products(
            db=db,
            vendor_id=tenant_context.vendor_id,
            product_ids=curation_data.product_ids,
            created_by_id=current_user.id,
        )
    except ValueError as e:  # unknown or unpublished product ids (was an unhandled 500)
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/me/curation", summary="Get my curated products")
async def get_my_curated_products(
    tenant_context: TenantContext = Depends(require_tenant_context),
    db: AsyncSession = Depends(get_session),
):
    """
    Get curated products for the current vendor.

    **Permissions**: VENDOR_ADMIN, VENDOR_EMPLOYEE

    Returns the list of products curated for this vendor's employees.
    """
    return await curation_service.get_curated_products(
        db=db, vendor_id=tenant_context.vendor_id
    )


@router.delete("/me/curation/{product_id}", summary="Remove curated product")
async def remove_curated_product(
    product_id: int,
    tenant_context: TenantContext = Depends(require_active_vendor),
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_active_user),
):
    """
    Remove a product from the current vendor's curated list.

    **Permissions**: VENDOR_ADMIN only
    **Requires**: Vendor must be ACTIVE
    """
    _require_vendor_admin(tenant_context)
    success = await curation_service.remove_curation(
        db=db, vendor_id=tenant_context.vendor_id, product_id=product_id
    )
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Curation not found"
        )
    return {"status": "success"}
