"""
Admin Order Management Routes
==============================

Administrative order management, fulfillment workflow, and customization approval.

Features:
- Order listing with advanced filters
- Fulfillment workflow (customization → processing → shipped → delivered)
- Order cancellation and completion
- Tracking updates
"""

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import APIRouter, Depends, Request, HTTPException, status, Query, UploadFile, File
from typing import List, Optional

from app.core.db import get_session
from app.core.cache import invalidate_cache
from app.core.ratelimit import rate_limit
from app.core.pagination import PaginatedParams, PaginatedResponse
from app.rbac.dependencies import require_permission
from app.auth.dependencies import get_current_active_user
from app.users.models import User
from app.orders.order_service import OrderService
from app.orders.schemas import OrderRead, VendorOrderResponse
from app.orders.models import Order
from app.orders.enums import OrderStatus
from app.core.permissions import ORDER_VIEW_ALL, ORDER_MANAGE
from app.orders.services.bulk_service import BulkOrderService
from app.core.celery_app import celery_app

router = APIRouter(prefix="/orders", tags=["ADMIN - ORDERS"])


async def _get_vendor_id(db: AsyncSession, user: User) -> Optional[int]:
    """Resolve vendor_id for the current user."""
    from app.profiles.models import VendorProfile, EmployeeProfile

    # 1. Try VendorProfile
    v_res = await db.execute(
        select(VendorProfile).where(VendorProfile.user_id == user.id)
    )
    v_prof = v_res.scalar_one_or_none()
    if v_prof:
        return v_prof.vendor_id

    # 2. Try EmployeeProfile
    e_res = await db.execute(
        select(EmployeeProfile).where(EmployeeProfile.user_id == user.id)
    )
    e_prof = e_res.scalar_one_or_none()
    if e_prof:
        return e_prof.vendor_id

    return None


# ============================================================================
# ADMIN ORDER LISTING & SEARCH
# ============================================================================


@router.get(
    "",
    response_model=PaginatedResponse[OrderRead],
    dependencies=[Depends(rate_limit(60, 60))],
)
@require_permission(ORDER_VIEW_ALL)
async def list_all_orders(
    request: Request,
    params: PaginatedParams = Depends(),
    status_filter: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """List all orders with standardized pagination and filtering."""
    order_service = OrderService(db)
    return await order_service.list_orders(params=params, status_filter=status_filter)


@router.post("/{order_id}/cancel", response_model=OrderRead)
@require_permission(ORDER_MANAGE)
async def admin_cancel_order(
    request: Request,
    order_id: int,
    reason: str,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """Cancel an order at any stage before delivery."""
    order_service = OrderService(db)

    order = await order_service.cancel_order(
        order_id=order_id,
        user_id=current_user.id,
        reason=reason,
    )

    # P0 FIX: Audit Log for Order Cancellation
    from app.audit.service import audit_service
    from app.audit.enums import AuditAction, AuditEntity

    await audit_service.log_action(
        db,
        user_id=current_user.id,
        action=AuditAction.UPDATE,
        entity_type=AuditEntity.ORDER,
        entity_id=str(order_id),
        changes={"status": "CANCELLED", "reason": reason},
        request=request,
    )

    # Invalidate order cache
    await invalidate_cache("orders")

    return order


# ============================================================================
# ADMIN FULFILLMENT DASHBOARD
# ============================================================================


@router.get(
    "/fulfillment/pending-customizations",
    response_model=List[OrderRead],
    dependencies=[Depends(rate_limit(60, 60))],
)
@require_permission(ORDER_MANAGE)
async def get_pending_customization_approvals(
    request: Request,
    limit: int = 50,
    offset: int = 0,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """Get orders awaiting customization approval."""
    # P1.2: Use service layer for status-based queries
    order_service = OrderService(db)
    orders = await order_service.get_orders_by_status(
        status=OrderStatus.CUSTOMIZATION_PENDING_APPROVAL,
        limit=limit,
        offset=offset,
        order_by="created_at",
    )

    return orders


@router.post("/{order_id}/approve-customization", response_model=OrderRead)
@require_permission(ORDER_MANAGE)
async def approve_order_customization(
    request: Request,
    order_id: int,
    approval_notes: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """Approve order customization and move to PROCESSING."""
    order_service = OrderService(db)

    order = await order_service.approve_customization(
        order_id=order_id,
        approved_by_user_id=current_user.id,
        approval_notes=approval_notes,
    )

    # P0 FIX: Audit Log for Customization Approval
    from app.audit.service import audit_service
    from app.audit.enums import AuditAction, AuditEntity

    await audit_service.log_action(
        db,
        user_id=current_user.id,
        action=AuditAction.APPROVE,
        entity_type=AuditEntity.ORDER,
        entity_id=str(order_id),
        changes={"step": "customization", "notes": approval_notes},
        request=request,
    )

    # Invalidate order cache
    await invalidate_cache("orders")

    return order


@router.post("/{order_id}/reject-customization", response_model=OrderRead)
@require_permission(ORDER_MANAGE)
async def reject_order_customization(
    request: Request,
    order_id: int,
    rejection_reason: str,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """Reject order customization and notify customer."""
    order_service = OrderService(db)

    order = await order_service.reject_customization(
        order_id=order_id,
        rejected_by_user_id=current_user.id,
        rejection_reason=rejection_reason,
    )

    # P0 FIX: Audit Log for Customization Rejection
    from app.audit.service import audit_service
    from app.audit.enums import AuditAction, AuditEntity

    await audit_service.log_action(
        db,
        user_id=current_user.id,
        action=AuditAction.REJECT,
        entity_type=AuditEntity.ORDER,
        entity_id=str(order_id),
        changes={"step": "customization", "reason": rejection_reason},
        request=request,
    )

    # Invalidate order cache
    await invalidate_cache("orders")

    return order


@router.post("/{order_id}/request-clarification", response_model=OrderRead)
@require_permission(ORDER_MANAGE)
async def request_customization_clarification(
    request: Request,
    order_id: int,
    clarification_note: str,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """Request better artwork/clarification without rejecting order."""
    order_service = OrderService(db)
    order = await order_service.request_customization_clarification(
        order_id=order_id,
        vendor_user_id=current_user.id,
        clarification_note=clarification_note,
    )
    return order


@router.post("/orders/{order_id}/clarify-customization", response_model=OrderRead)
async def submit_customization_clarification(
    order_id: int,
    update_data: List[dict],
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    User: Update customization data in response to vendor request.

    **Workflow Transition:** REQUIRES_CLARIFICATION → CUSTOMIZATION_PENDING_APPROVAL

    Re-submits order for vendor review after making requested changes.
    """
    # P1.2: Use service layer for order lookup
    order_service = OrderService(db)
    order = await order_service.get_order_by_id(order_id)

    if not order:
        from fastapi import HTTPException

        raise HTTPException(status_code=404, detail="Order not found")

    if order.user_id != current_user.id:
        from fastapi import HTTPException

        raise HTTPException(
            status_code=403, detail="Not authorized to modify this order"
        )

    order_service = OrderService(db)
    order = await order_service.submit_customization_clarification(
        order_id=order_id,
        user_id=current_user.id,
        new_customization_data=update_data,
    )
    return order


@router.get(
    "/fulfillment/processing",
    response_model=List[OrderRead],
    dependencies=[Depends(rate_limit(60, 60))],
)
@require_permission(ORDER_MANAGE)
async def get_orders_in_processing(
    request: Request,
    limit: int = 50,
    offset: int = 0,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """Get orders currently in production (PROCESSING status)."""
    # P1.2: Use service layer for status-based queries
    order_service = OrderService(db)
    orders = await order_service.get_orders_by_status(
        status=OrderStatus.PROCESSING,
        limit=limit,
        offset=offset,
        order_by="expected_delivery_date",
    )

    return orders


@router.post("/{order_id}/mark-shipped", response_model=OrderRead)
@require_permission(ORDER_MANAGE)
async def mark_order_shipped(
    request: Request,
    order_id: int,
    courier_name: str,
    tracking_number: str,
    tracking_url: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """Mark order as shipped and attach tracking details."""
    order_service = OrderService(db)

    order = await order_service.ship_order(
        order_id=order_id,
        shipped_by_user_id=current_user.id,
        courier_name=courier_name,
        tracking_number=tracking_number,
        tracking_url=tracking_url,
    )

    await invalidate_cache("orders")

    return order


@router.post("/{order_id}/mark-delivered", response_model=OrderRead)
@require_permission(ORDER_MANAGE)
async def mark_order_delivered(
    request: Request,
    order_id: int,
    delivery_notes: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """Mark order as delivered to customer."""
    order_service = OrderService(db)

    order = await order_service.deliver_order(
        order_id=order_id,
        delivered_by_user_id=current_user.id,
        reason=delivery_notes,
    )

    # Invalidate order cache
    await invalidate_cache("orders")

    return order


@router.post("/{order_id}/complete", response_model=OrderRead)
@require_permission(ORDER_MANAGE)
async def mark_order_completed(
    request: Request,
    order_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """Mark order as completed (final closure)."""
    order_service = OrderService(db)

    order = await order_service.complete_order(
        order_id=order_id,
        completed_by_user_id=current_user.id,
    )

    # Invalidate order cache
    await invalidate_cache("orders")

    return order
@router.post("/bulk-tracking-update")
@require_permission(ORDER_MANAGE)
async def bulk_tracking_update(
    file: UploadFile = File(...),
    vendor_id: Optional[int] = Query(None, description="Vendor ID to update for"),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Bulk update order tracking numbers via CSV.
    
    **CSV Format**: 
    order_number, courier_name, tracking_number, tracking_url (optional)
    """
    if not file.filename or not file.filename.endswith(".csv"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only CSV files are supported."
        )
    
    # Resolve vendor_id if not provided
    actual_vendor_id = vendor_id
    if not actual_vendor_id:
        actual_vendor_id = await _get_vendor_id(db, current_user)
    
    if not actual_vendor_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Vendor ID is required for bulk tracking updates."
        )

    content = await file.read()
    content_str = content.decode("utf-8")
    
    bulk_service = BulkOrderService(db)
    # Initialize batch (runs in request)
    batch = await bulk_service.initiate_bulk_tracking_update(
        vendor_id=actual_vendor_id,
        user_id=current_user.id,
        filename=file.filename,
        content=content_str
    )
    
    # Trigger background task (runs in Celery)
    celery_app.send_task(
        "app.tasks.order_tasks.process_bulk_tracking_task",
        kwargs={"batch_id": batch.batch_id, "content": content_str}
    )
    
    return {
        "message": "Bulk tracking update started in background.",
        "batch_id": batch.batch_id,
        "total_rows": batch.total_rows,
        "status": "processing"
    }
