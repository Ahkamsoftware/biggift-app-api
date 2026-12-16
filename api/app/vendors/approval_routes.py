"""
Vendor Approval Routes

Admin endpoints for vendor approval/rejection workflows.
"""

from fastapi import APIRouter, Depends, HTTPException, status, Body
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional

from app.core.db import get_session
from app.users.models import User
from app.rbac.dependencies import PlatformPermissionChecker
from app.core.permissions import VENDOR_APPROVE
from app.vendors.approval_service import (
    vendor_approval_service,
    get_vendor_approval_service,
)

router = APIRouter(prefix="/vendors", tags=["Admin - Vendor Approval"])


class VendorApprovalRequest(BaseModel):
    """Request schema for vendor approval"""

    admin_email: Optional[str] = Field(
        None,
        description="Email for vendor admin user (optional, defaults to vendor contact email)",
    )
    send_notification: bool = Field(
        True, description="Whether to send approval notification email"
    )


class VendorRejectionRequest(BaseModel):
    """Request schema for vendor rejection"""

    reason: str = Field(
        ..., min_length=10, max_length=500, description="Reason for rejection"
    )
    send_notification: bool = Field(
        True, description="Whether to send rejection notification email"
    )


class VendorApprovalResponse(BaseModel):
    """Response schema for vendor approval"""

    vendor_id: int
    vendor_name: str
    status: str
    admin_user: dict
    wallet: Optional[dict]
    approved_at: str


class VendorRejectionResponse(BaseModel):
    """Response schema for vendor rejection"""

    vendor_id: int
    vendor_name: str
    status: str
    rejection_reason: str
    rejected_at: str
    rejected_by: int


@router.post(
    "/{vendor_id}/approve",
    response_model=VendorApprovalResponse,
    status_code=status.HTTP_200_OK,
)
async def approve_vendor(
    vendor_id: int,
    # approval_data: Optional[VendorApprovalRequest] = Body(None),
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(PlatformPermissionChecker(VENDOR_APPROVE)),
):
    """Approve a vendor and automate complete onboarding."""
    # Handle optional body by defaulting to a new request instance
    # data = approval_data or VendorApprovalRequest()

    result = await vendor_approval_service.approve_vendor(
        db=db,
        vendor_id=vendor_id,
        admin_id=current_user.id,
        admin_email=None,
        send_notification=True,
    )

    return VendorApprovalResponse(**result)


@router.post(
    "/{vendor_id}/reject",
    response_model=VendorRejectionResponse,
    status_code=status.HTTP_200_OK,
)
async def reject_vendor(
    vendor_id: int,
    rejection_data: VendorRejectionRequest,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(PlatformPermissionChecker(VENDOR_APPROVE)),
):
    """Reject a vendor application with reason and notification."""
    result = await vendor_approval_service.reject_vendor(
        db=db,
        vendor_id=vendor_id,
        admin_id=current_user.id,
        reason=rejection_data.reason,
        send_notification=rejection_data.send_notification,
    )

    return VendorRejectionResponse(**result)
