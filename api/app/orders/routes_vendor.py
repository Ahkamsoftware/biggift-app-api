from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.db import get_session
from app.auth.dependencies import get_current_active_user
from app.rbac.dependencies import require_permission
from app.core.permissions import ORDER_READ
from app.users.models import User
from app.orders.order_service import OrderService
from app.orders.schemas import VendorOrderResponse
from app.orders.enums import OrderStatus, DeliveryStatus, PaymentStatus
from app.core.pagination import PaginatedParams, PaginatedResponse

router = APIRouter(prefix="/orders", tags=["VENDOR - ORDERS"])


async def _get_vendor_id(db: AsyncSession, user: User) -> Optional[int]:
    """Resolve vendor_id for the current user."""
    from app.profiles.models import VendorProfile, EmployeeProfile

    # Check VendorProfile
    v_res = await db.execute(
        select(VendorProfile).where(VendorProfile.user_id == user.id)
    )
    v_prof = v_res.scalar_one_or_none()
    if v_prof:
        return v_prof.vendor_id

    # Check EmployeeProfile
    e_res = await db.execute(
        select(EmployeeProfile).where(EmployeeProfile.user_id == user.id)
    )
    e_prof = e_res.scalar_one_or_none()
    if e_prof:
        return e_prof.vendor_id
    
    return None


@router.get(
    "",
    response_model=PaginatedResponse[VendorOrderResponse],
    summary="List vendor orders (Optimized)",
    description="Retrieve paginated list of orders for the current vendor with employee details and item counts.",
)
@require_permission(ORDER_READ)
async def list_vendor_orders(
    params: PaginatedParams = Depends(),
    status: Optional[OrderStatus] = Query(None),
    delivery_status: Optional[str] = Query(None),
    payment_status: Optional[str] = Query(None),
    vendor_id: Optional[int] = Query(None, description="Required for Super Admin only"),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Vendor-optimized order listing.
    """
    if not vendor_id:
        vendor_id = await _get_vendor_id(db, current_user)

    if not vendor_id and not current_user.is_superuser:
        raise HTTPException(
            status_code=403, detail="Vendor ID not found for current user"
        )

    order_service = OrderService(db)

    # Convert string filters to Enums if provided
    d_status = None
    if delivery_status:
        try:
            d_status = DeliveryStatus(delivery_status)
        except ValueError:
            pass

    p_status = None
    if payment_status:
        try:
            p_status = PaymentStatus(payment_status)
        except ValueError:
            pass
    
    if not vendor_id and not current_user.is_superuser:
        raise HTTPException(
            status_code=403, detail="Vendor ID not found for current user"
        )
        
    return await order_service.list_vendor_orders(
        vendor_id=vendor_id,
        params=params,
        status=status,
        delivery_status=d_status,
        payment_status=p_status,
    )


@router.get(
    "/{order_id}",
    response_model=VendorOrderResponse,
    summary="Get vendor order details",
)
@require_permission(ORDER_READ)
async def get_vendor_order_detail(
    order_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Get full details of a specific order including items and employee info.
    """
    vendor_id = await _get_vendor_id(db, current_user)
    
    if not vendor_id and not current_user.is_superuser:
        raise HTTPException(
            status_code=403, detail="Vendor ID not found for current user"
        )

    order_service = OrderService(db)
    order = await order_service.get_vendor_order_detail(order_id=order_id, vendor_id=vendor_id)
    
    if not order:
        raise HTTPException(status_code=404, detail="Order not found or not authorized")
        
    return order
