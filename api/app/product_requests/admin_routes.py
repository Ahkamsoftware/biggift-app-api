"""
Product Request Admin Routes.

Endpoints for admins to review and manage product requests.
"""

from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.users.models import User
from app.rbac.dependencies import PlatformPermissionChecker
from app.core.permissions import PRODUCT_REQUEST_READ, PRODUCT_REQUEST_UPDATE
from app.product_requests.schemas import (
    ProductRequestResponse,
    RequestStatusUpdate,
)
from app.product_requests.service import product_request_service, ProductRequestService
from app.product_requests.enums import RequestStatus
from app.core.pagination import PaginatedParams, PaginatedResponse

router = APIRouter(prefix="/product-requests", tags=["ADMIN - PRODUCT REQUESTS"])


@router.get("/", response_model=PaginatedResponse[ProductRequestResponse])
async def list_all_requests(
    status: Optional[RequestStatus] = None,
    vendor_id: Optional[int] = None,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(PlatformPermissionChecker(PRODUCT_REQUEST_READ)),
    service: ProductRequestService = Depends(lambda: product_request_service),
):
    """
    List all product requests.
    """
    params = PaginatedParams(page=page, page_size=limit, sort_order="desc")
    return await service.list_requests(
        db=db,
        params=params,
        vendor_id=vendor_id,
        status=status,
    )


@router.patch("/{request_id}/status", response_model=ProductRequestResponse)
async def update_request_status(
    request_id: int,
    status_update: RequestStatusUpdate,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(PlatformPermissionChecker(PRODUCT_REQUEST_UPDATE)),
    service: ProductRequestService = Depends(lambda: product_request_service),
):
    """
    Approve or reject a product request.
    """
    request = await service.update_request_status(
        db=db,
        request_id=request_id,
        status=status_update.status,
        reviewer_id=current_user.id,
        admin_comments=status_update.admin_comments,
    )

    if not request:
        raise HTTPException(status_code=404, detail="Request not found")

    return request
