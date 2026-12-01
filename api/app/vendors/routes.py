"""
Vendor API Endpoints for BigWish Platform

Provides REST API for vendor (tenant) management using unified Vendor model
with status-based lifecycle (PENDING → ACTIVE → SUSPENDED/REJECTED).

Architecture:
- Public endpoints: /apply (no auth)
- Admin endpoints: /, /{vendor_id}/*, /approve, /reject, /suspend, /activate
- Vendor self-service: /me/*
"""

from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, status, Query, UploadFile, File
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.core.pagination import PaginatedParams, PaginatedResponse
from app.core.tenant_context import (
    TenantContext,
    require_tenant_context,
    require_active_vendor,
)
from app.vendors.models import Vendor, VendorStatus, SubscriptionTier
from app.vendors.services import vendor_service, VendorService, get_vendor_service
from app.vendors.task_service import vendor_task_service
from app.vendors.curation_service import curation_service
from app.analytics.vendor_service import VendorAnalyticsService
from app.vendors.schemas import (
    VendorApplySchema,
    VendorCreateSchema,
    VendorUpdateSchema,
    VendorSelfUpdateSchema,
    VendorSuspendSchema,
    VendorRejectSchema,
    VendorResponseSchema,
    VendorStatsResponseSchema,
    VendorApprovalResponseSchema,
    ProductCurationCreateSchema,
)
from app.users.models import User
from app.users.enums import UserType
from app.auth.dependencies import (
    get_current_superuser,
    get_current_active_user,
)
from app.profiles.models import VendorProfile
from app.core.media_service import MediaUploadService

router = APIRouter(prefix="/vendors", tags=["ADMIN - VENDORS"])


# ============================================================================
# PUBLIC ENDPOINTS (No Authentication Required)
# ============================================================================


@router.post(
    "/apply",
    response_model=VendorResponseSchema,
    status_code=status.HTTP_201_CREATED,
    tags=["PUBLIC - VENDORS"],
    summary="Submit vendor application",
    description="Submit application to become a vendor/brand store on BigGift platform.",
)
async def submit_vendor_application(
    application_data: VendorApplySchema,
    db: AsyncSession = Depends(get_session),
    service: VendorService = Depends(get_vendor_service),
):
    """Submit a vendor application."""
    vendor = await service.create_pending_vendor(
        db=db,
        company_name=application_data.company_name,
        contact_name=application_data.contact_name,
        contact_email=application_data.contact_email,
        contact_phone=application_data.contact_phone,
        industry=application_data.industry,
        number_of_employees=application_data.number_of_employees,
        business_address=application_data.business_address,
        application_message=application_data.application_message,
    )

    return vendor


# ============================================================================
# PLATFORM ADMIN ENDPOINTS
# ============================================================================


@router.post(
    "/",
    response_model=VendorResponseSchema,
    status_code=status.HTTP_201_CREATED,
    summary="Create vendor (admin)",
)
async def create_vendor(
    vendor_data: VendorCreateSchema,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_superuser),
    service: VendorService = Depends(get_vendor_service),
):
    """Create a new vendor directly as ACTIVE."""
    vendor = await service.create_vendor(
        db=db,
        company_name=vendor_data.company_name,
        slug=vendor_data.slug,
        business_registration_number=vendor_data.business_registration_number,
        tax_id=vendor_data.tax_id,
        business_address=vendor_data.business_address,
        company_logo_url=vendor_data.company_logo_url,
        contact_name=vendor_data.contact_name,
        contact_email=vendor_data.contact_email,
        contact_phone=vendor_data.contact_phone,
        industry=vendor_data.industry,
        number_of_employees=vendor_data.number_of_employees,
        application_message=vendor_data.application_message,
        subscription_tier=vendor_data.subscription_tier,
        metadata=vendor_data.metadata,
        created_by_id=current_user.id,
    )

    return vendor

@router.post(
    "/{vendor_id}/upload-logo",
    response_model=VendorResponseSchema,
    summary="Upload vendor logo",
)
async def upload_vendor_logo(
    vendor_id: int,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_superuser),
    service: VendorService = Depends(get_vendor_service),
):
    """
    Upload a vendor logo to Cloudinary and update the vendor.
    """
    # Verify vendor exists
    vendor = await service.get_vendor(db, vendor_id)
    if not vendor:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Vendor not found"
        )
    
    upload_result = await MediaUploadService.upload_vendor_logo(file, vendor_id)
    
    # Update vendor with new logo URL
    updated_vendor = await service.update_vendor(db, vendor_id, company_logo_url=upload_result["url"])
    return updated_vendor





@router.get(
    "/",
    response_model=PaginatedResponse[VendorResponseSchema],
    summary="List all vendors",
)
async def list_vendors(
    params: PaginatedParams = Depends(),
    status_list: Optional[List[VendorStatus]] = Query(None, alias="status"),
    industry: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_superuser),
    service: VendorService = Depends(get_vendor_service),
):
    """
    List all vendors with standardized pagination and filtering.

    **Permissions**: Platform ADMIN only

    Returns vendors in all statuses: PENDING, ACTIVE, REJECTED, SUSPENDED.
    """
    return await service.get_all_vendors(
        db=db, params=params, status_list=status_list, industry=industry
    )


@router.get(
    "/{vendor_id}", response_model=VendorResponseSchema, summary="Get vendor details"
)
async def get_vendor(
    vendor_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_superuser),
    service: VendorService = Depends(get_vendor_service),
):
    """
    Get vendor details by ID.

    **Permissions**: Platform ADMIN only
    """
    vendor = await service.get_vendor(db, vendor_id)

    if not vendor:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Vendor not found"
        )

    return vendor


@router.patch(
    "/{vendor_id}", response_model=VendorResponseSchema, summary="Update vendor (admin)"
)
async def update_vendor(
    vendor_id: int,
    vendor_data: VendorUpdateSchema,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_superuser),
    service: VendorService = Depends(get_vendor_service),
):
    """
    Update vendor information.

    **Permissions**: Platform ADMIN only

    Note: Use separate endpoints to suspend/activate/approve/reject vendors.
    This endpoint is for updating business information only.
    """
    updates = vendor_data.model_dump(exclude_unset=True)

    vendor = await service.update_vendor(db, vendor_id, **updates)

    if not vendor:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Vendor not found"
        )

    return vendor


@router.post(
    "/{vendor_id}/upload-logo",
    response_model=VendorResponseSchema,
    summary="Upload vendor logo",
)
async def upload_vendor_logo_route(
    vendor_id: int,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_superuser),
    service: VendorService = Depends(get_vendor_service),
):
    """
    Upload a logo for a vendor.
    """
    # 1. Upload to Cloudinary
    upload_result = await CloudinaryService.upload_vendor_logo(file, vendor_id)
    
    # 2. Update Vendor in DB
    vendor = await service.update_vendor(
        db, vendor_id, company_logo_url=upload_result["url"]
    )
    if not vendor:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Vendor not found"
        )
        
    return vendor


@router.post(
    "/{vendor_id}/suspend",
    response_model=VendorResponseSchema,
    summary="Suspend vendor",
)
async def suspend_vendor(
    vendor_id: int,
    suspend_data: VendorSuspendSchema,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_superuser),
    service: VendorService = Depends(get_vendor_service),
):
    """
    Suspend an active vendor.

    **Permissions**: Platform ADMIN only

    Changes vendor status from ACTIVE → SUSPENDED.
    Suspended vendors cannot access the platform. All vendor users will be blocked.
    Vendors can be reactivated later using the /activate endpoint.
    """
    vendor = await service.suspend_vendor(
        db=db,
        vendor_id=vendor_id,
        suspended_by_id=current_user.id,
        reason=suspend_data.reason,
    )

    if not vendor:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Vendor not found"
        )

    return vendor


@router.post(
    "/{vendor_id}/activate",
    response_model=VendorResponseSchema,
    summary="Activate suspended vendor",
)
async def activate_vendor(
    vendor_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_superuser),
    service: VendorService = Depends(get_vendor_service),
):
    """
    Activate a suspended vendor.

    **Permissions**: Platform ADMIN only

    Changes vendor status from SUSPENDED → ACTIVE.
    Vendor users will regain access to the platform.
    """
    vendor = await service.activate_vendor(db, vendor_id)

    if not vendor:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Vendor not found"
        )

    return vendor


@router.get(
    "/{vendor_id}/stats",
    response_model=VendorStatsResponseSchema,
    summary="Get vendor statistics",
)
async def get_vendor_stats(
    vendor_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_superuser),
    service: VendorService = Depends(get_vendor_service),
):
    """
    Get vendor statistics.

    **Permissions**: Platform ADMIN only

    Returns statistics including user counts, subscription tier, and status.
    """
    stats = await service.get_vendor_stats(db, vendor_id)
    return VendorStatsResponseSchema(**stats)


@router.get(
    "/{vendor_id}/tasks",
    status_code=status.HTTP_200_OK,
)
async def get_vendor_tasks(
    vendor_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_active_user)
):
    """Get actionable tasks/to-do list for the vendor admin."""
    # Ensure user is restricted to their own vendor unless super admin
    if current_user.user_type != UserType.SUPER_ADMIN:
        profile_res = await db.execute(select(VendorProfile).where(VendorProfile.user_id == current_user.id))
        profile = profile_res.scalar_one_or_none()
        if not profile or profile.vendor_id != vendor_id:
            raise HTTPException(status_code=403, detail="Not authorized for this vendor")

    return await vendor_task_service.get_pending_tasks(db, vendor_id)


@router.get(
    "/{vendor_id}/analytics",
    status_code=status.HTTP_200_OK,
    tags=["VENDORS - DASHBOARD"],
)
async def get_vendor_analytics(
    vendor_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_active_user)
):
    """Get rich dashboard analytics for the vendor."""
    # Ensure user is restricted to their own vendor unless super admin
    if current_user.user_type != UserType.SUPER_ADMIN:
        profile_res = await db.execute(select(VendorProfile).where(VendorProfile.user_id == current_user.id))
        profile = profile_res.scalar_one_or_none()
        if not profile or profile.vendor_id != vendor_id:
            raise HTTPException(status_code=403, detail="Not authorized for this vendor")

    analytics_service = VendorAnalyticsService(db, vendor_id)
    
    return {
        "sales_overview": await analytics_service.get_sales_overview(),
        "top_products": await analytics_service.get_top_products(),
        "revenue_by_category": await analytics_service.get_revenue_by_category(),
        "points_velocity": await analytics_service.get_points_velocity(),
        "voucher_stats": await analytics_service.get_voucher_stats(),
    }



