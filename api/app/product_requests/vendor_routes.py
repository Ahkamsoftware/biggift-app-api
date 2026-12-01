"""
Product Request Vendor Routes.

Endpoints for vendors to manage their product requests.
"""

from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.db import get_session
from app.users.models import User
from app.auth.dependencies import get_current_active_user
from app.product_requests.schemas import (
    ProductRequestCreate,
    ProductRequestResponse,
    ProductRequestUpdate,
)
from app.product_requests.service import product_request_service, ProductRequestService
from app.core.pagination import PaginatedParams, PaginatedResponse
from app.profiles.models import VendorProfile, EmployeeProfile

router = APIRouter(
    prefix="/product-requests", tags=["VENDOR - REQUESTS"]
)


@router.post(
    "/", response_model=ProductRequestResponse, status_code=status.HTTP_201_CREATED
)
async def create_request(
    request_data: ProductRequestCreate,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_active_user),
    service: ProductRequestService = Depends(lambda: product_request_service),
):
    """
    Submit a new product request.
    """
    # Resolve vendor_id from VendorProfile or EmployeeProfile

    # Try finding VendorProfile first (Vendor Admin)
    result = await db.execute(
        select(VendorProfile).where(VendorProfile.user_id == current_user.id)
    )
    vendor_profile = result.scalar_one_or_none()

    if vendor_profile:
        vendor_id = vendor_profile.vendor_id
    else:
        # Try finding EmployeeProfile
        result = await db.execute(
            select(EmployeeProfile).where(EmployeeProfile.user_id == current_user.id)
        )
        employee_profile = result.scalar_one_or_none()
        if employee_profile:
            vendor_id = employee_profile.vendor_id
        else:
            # Check for superuser override or fail
            if current_user.is_superuser:
                # Superusers purely creating requests might not have a vendor logic yet,
                # but let's just fail for now as this is a Vendor API.
                pass

            raise HTTPException(
                status_code=403, detail="User is not associated with any vendor."
            )

    return await service.create_request(
        db=db,
        request_data=request_data.model_dump(),
        vendor_id=vendor_id,
        requester_id=current_user.id,
    )


@router.get("/", response_model=PaginatedResponse[ProductRequestResponse])
async def list_my_requests(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_active_user),
    service: ProductRequestService = Depends(lambda: product_request_service),
):
    """
    List my product requests.
    """
    # Resolve vendor_id
    vendor_id = None

    # Try finding VendorProfile first
    result = await db.execute(
        select(VendorProfile).where(VendorProfile.user_id == current_user.id)
    )
    vendor_profile = result.scalar_one_or_none()

    if vendor_profile:
        vendor_id = vendor_profile.vendor_id
    else:
        # Try finding EmployeeProfile
        result = await db.execute(
            select(EmployeeProfile).where(EmployeeProfile.user_id == current_user.id)
        )
        employee_profile = result.scalar_one_or_none()
        if employee_profile:
            vendor_id = employee_profile.vendor_id
        else:
            # If no vendor found, return empty list
            return {
                "data": [],
                "meta": {
                    "total_count": 0,
                    "total_pages": 0,
                    "current_page": page,
                    "page_size": limit,
                }
            }

    params = PaginatedParams(page=page, page_size=limit, sort_order="desc")
    return await service.list_requests(
        db=db,
        params=params,
        vendor_id=vendor_id,
        # We allow seeing all requests for the vendor
    )


@router.get("/{request_id}", response_model=ProductRequestResponse)
async def get_request(
    request_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_active_user),
    service: ProductRequestService = Depends(lambda: product_request_service),
):
    """
    Get details of a request.
    """
    request = await service.get_request(db, request_id)
    if not request:
        raise HTTPException(status_code=404, detail="Request not found")

    # Security check: ensure belongs to this user's vendor
    # Resolve vendor_id
    vendor_id = None
    result = await db.execute(
        select(VendorProfile).where(VendorProfile.user_id == current_user.id)
    )
    vendor_profile = result.scalar_one_or_none()

    if vendor_profile:
        vendor_id = vendor_profile.vendor_id
    else:
        result = await db.execute(
            select(EmployeeProfile).where(EmployeeProfile.user_id == current_user.id)
        )
        employee_profile = result.scalar_one_or_none()
        if employee_profile:
            vendor_id = employee_profile.vendor_id

    if not vendor_id or request.vendor_id != vendor_id:
        # Unless superuser
        if not current_user.is_superuser:
            raise HTTPException(
                status_code=403, detail="Not authorized to view this request"
            )

    return request
