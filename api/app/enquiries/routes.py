from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.core.tenant_context import (
    TenantContext,
    get_public_tenant_context,
    get_tenant_context,
    require_tenant_context,
)
from app.auth.dependencies import get_current_user
from app.users.models import User
from app.rbac.dependencies import PermissionChecker
from app.enquiries.schemas import (
    EnquiryCreate,
    EnquiryRead,
    EnquiryList,
    EnquiryUpdate,
    ReplyCreate,
    ReplyRead,
)
from app.enquiries.services import get_enquiry_service, EnquiryService
from app.enquiries.enums import EnquiryStatus

public_router = APIRouter(prefix="/enquiries", tags=["PUBLIC - ENQUIRIES"])
admin_router = APIRouter(prefix="/enquiries", tags=["ADMIN - ENQUIRIES"])


def _is_platform_admin(user: User) -> bool:
    """BigGift staff (super admin and platform admins) see enquiries across all clients."""
    from app.users.enums import UserType
    return bool(user.is_superuser) or user.user_type in (UserType.SUPER_ADMIN, UserType.ADMIN)


# ============================================================================
# PUBLIC ENDPOINTS
# ============================================================================


@public_router.post(
    "",
    status_code=status.HTTP_201_CREATED,
    tags=["PUBLIC - ENQUIRIES"],
)
async def create_public_enquiry(
    schema: EnquiryCreate,
    db: AsyncSession = Depends(get_session),
    service: EnquiryService = Depends(get_enquiry_service),
):
    """
    Publicly accessible endpoint for submitting enquiries.
    These are platform-level enquiries handled by Super Admins.
    """
    return await service.create_enquiry(db, None, schema)


# ============================================================================
# ADMIN ENDPOINTS
# ============================================================================


@admin_router.get(
    "",
    response_model=List[EnquiryList],
    dependencies=[Depends(PermissionChecker("enquiry:view"))],
    tags=["ADMIN - ENQUIRIES"],
)
async def list_enquiries(
    enquiry_status: Optional[EnquiryStatus] = Query(None, alias="status"),
    assigned_to: Optional[int] = None,
    vendor_id: Optional[int] = Query(None, description="Filter by vendor ID. Superadmins only."),
    offset: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
    tenant_context: Optional[TenantContext] = Depends(get_tenant_context),
    service: EnquiryService = Depends(get_enquiry_service),
):
    """
    List enquiries. 
    Superadmins can see all or filter by vendor. 
    Vendor users only see their own.
    """
    allow_all = False
    effective_vendor_id = None

    if _is_platform_admin(current_user):
        if vendor_id is not None:
            effective_vendor_id = vendor_id
        else:
            allow_all = True
    else:
        if not tenant_context:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Vendor context required for non-superusers",
            )
        effective_vendor_id = tenant_context.vendor_id

    enquiries, total = await service.get_enquiries(
        db,
        effective_vendor_id,
        status=enquiry_status,
        assigned_to=assigned_to,
        offset=offset,
        limit=limit,
        allow_all=allow_all,
    )
    return enquiries


@admin_router.get(
    "/{enquiry_id}",
    response_model=EnquiryRead,
    dependencies=[Depends(PermissionChecker("enquiry:view"))],
    tags=["ADMIN - ENQUIRIES"],
)
async def get_enquiry_details(
    enquiry_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
    tenant_context: Optional[TenantContext] = Depends(get_tenant_context),
    service: EnquiryService = Depends(get_enquiry_service),
):
    """
    Get full details of a specific enquiry.
    """
    vendor_id = tenant_context.vendor_id if tenant_context else None
    enquiry = await service.get_enquiry(
        db, enquiry_id, vendor_id, is_superuser=_is_platform_admin(current_user)
    )
    if not enquiry:
        raise HTTPException(status_code=404, detail="Enquiry not found")
    return enquiry


@admin_router.patch(
    "/{enquiry_id}",
    response_model=EnquiryRead,
    dependencies=[Depends(PermissionChecker("enquiry:manage"))],
    tags=["ADMIN - ENQUIRIES"],
)
async def update_enquiry_meta(
    enquiry_id: int,
    schema: EnquiryUpdate,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
    tenant_context: Optional[TenantContext] = Depends(get_tenant_context),
    service: EnquiryService = Depends(get_enquiry_service),
):
    """
    Update enquiry status, priority, or assignment.
    """
    vendor_id = tenant_context.vendor_id if tenant_context else None
    enquiry = await service.update_enquiry(
        db,
        enquiry_id,
        vendor_id,
        schema,
        current_user.id,
        is_superuser=_is_platform_admin(current_user),
    )
    if not enquiry:
        raise HTTPException(status_code=404, detail="Enquiry not found")
    return enquiry


@admin_router.post(
    "/{enquiry_id}/reply",
    response_model=ReplyRead,
    dependencies=[Depends(PermissionChecker("enquiry:reply"))],
    tags=["ADMIN - ENQUIRIES"],
)
async def reply_to_enquiry(
    enquiry_id: int,
    schema: ReplyCreate,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
    tenant_context: Optional[TenantContext] = Depends(get_tenant_context),
    service: EnquiryService = Depends(get_enquiry_service),
):
    """
    Send a reply to the customer and update enquiry status.
    """
    vendor_id = tenant_context.vendor_id if tenant_context else None
    reply = await service.create_reply(
        db,
        enquiry_id,
        vendor_id,
        schema,
        current_user.id,
        is_superuser=_is_platform_admin(current_user),
    )
    if not reply:
        raise HTTPException(status_code=404, detail="Enquiry not found")
    return reply
