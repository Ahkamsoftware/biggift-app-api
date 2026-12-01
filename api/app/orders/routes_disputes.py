"""
Returns & Refunds Routes
=========================

Customer return requests, admin review workflow, and refund management.

Workflow:
1. Customer submits return request (DELIVERED orders only)
2. Admin approves/rejects return
3. If approved: customer ships item back
4. Admin marks return received
5. Admin inspects return and approves refund
6. Large refunds (>5000) require additional approval
"""

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import Optional
from datetime import datetime

from app.core.db import get_session
from app.core.ratelimit import rate_limit
from app.rbac.dependencies import require_permission
from app.auth.dependencies import get_current_active_user
from app.users.models import User
from app.orders.order_service import OrderService
from app.orders.schemas import (
    OrderRead,
    OrderReturnRequestCreate,
    OrderReturnRequestRead,
)
from app.orders.enums import RefundReason
from app.core.permissions import ORDER_MANAGE

router = APIRouter()


# ============================================================================
# CUSTOMER RETURN REQUESTS
# ============================================================================


@router.post("/orders/{order_id}/return", response_model=OrderReturnRequestRead, dependencies=[Depends(rate_limit(5, 3600))])
async def submit_return_request(
    order_id: int,
    request_data: OrderReturnRequestCreate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    User: Initiate a return request for a delivered order.
    
    **Requirements:**
    - Order must be in DELIVERED status
    - Within return window (7 days from delivery)
    - Must provide reason and optional proof (photos for damage/defect)
    
    **Rate Limit:** 5 requests per hour (prevent abuse)
    
    **Workflow:** Creates return request → Admin reviews → If approved, customer ships back
    """
    order_service = OrderService(db)

    # Map string reason to Enum
    try:
        reason_enum = RefundReason(request_data.reason)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Invalid reason. Allowed: {[r.value for r in RefundReason]}",
        )

    return_request = await order_service.submit_return_request(
        order_id=order_id,
        user_id=current_user.id,
        reason=reason_enum,
        description=request_data.description,
        proof_media_urls=request_data.proof_media_urls,
    )
    
    return return_request


# ============================================================================
# ADMIN RETURN REVIEW
# ============================================================================


@router.post("/admin/orders/returns/{request_id}/review", response_model=OrderRead)
@require_permission(ORDER_MANAGE)
async def review_return_request(
    request: Request,
    request_id: int,
    approved: bool,
    admin_notes: str,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Admin: Approve or reject a return request.
    
    **Actions:**
    - If approved: Sends return shipping label to customer
    - If rejected: Notifies customer with admin notes
    
    **P0 Fix:** Includes audit logging
    """
    order_service = OrderService(db)

    order = await order_service.process_return_review(
        return_request_id=request_id,
        admin_user_id=current_user.id,
        approved=approved,
        admin_notes=admin_notes,
    )

    # P0 FIX: Audit Log for Return Review
    from app.audit.service import audit_service
    from app.audit.enums import AuditAction, AuditEntity

    audit_action = AuditAction.APPROVE if approved else AuditAction.REJECT
    await audit_service.log_action(
        db,
        user_id=current_user.id,
        action=audit_action,
        entity_type=AuditEntity.ORDER,
        entity_id=str(order.id),
        changes={
            "step": "return_request_review",
            "return_request_id": request_id,
            "approved": approved,
            "notes": admin_notes,
        },
        request=request,
    )

    return order


@router.post("/admin/orders/{order_id}/return/received", response_model=OrderRead)
@require_permission(ORDER_MANAGE)
async def mark_return_received(
    request: Request,
    order_id: int,
    notes: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Admin: Mark returned items as received at warehouse.
    
    **Workflow:** Customer ships → Warehouse receives → Admin inspects
    
    Stock is NOT yet returned to inventory (pending inspection).
    """
    order_service = OrderService(db)
    order = await order_service.mark_return_received(
        order_id=order_id,
        received_by_user_id=current_user.id,
        notes=notes,
    )
    
    # P0 FIX: Audit Log for Return Receipt
    from app.audit.service import audit_service
    from app.audit.enums import AuditAction, AuditEntity

    await audit_service.log_action(
        db,
        user_id=current_user.id,
        action=AuditAction.UPDATE,
        entity_type=AuditEntity.ORDER,
        entity_id=str(order_id),
        changes={
            "action": "RETURN_RECEIVED",
            "notes": notes,
            "received_by": current_user.id,
        },
        request=request,
    )
    
    return order


@router.post("/admin/orders/{order_id}/return/inspect", response_model=OrderRead)
@require_permission(ORDER_MANAGE)
async def inspect_return(
    request: Request,
    order_id: int,
    approved: bool,
    notes: str,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Admin: Complete return inspection and determine refund eligibility.
    
    **Actions:**
    - If approved: Processes refund, returns stock to inventory
    - If rejected: Denies refund, may offer customer to ship back
    
    **P0 Fix:** Includes audit logging for financial decision
    """
    order_service = OrderService(db)
    order = await order_service.inspect_return(
        order_id=order_id,
        inspected_by_user_id=current_user.id,
        approved=approved,
        inspection_notes=notes,
    )
    
    # P0 FIX: Audit Log for Return Inspection
    from app.audit.service import audit_service
    from app.audit.enums import AuditAction, AuditEntity

    audit_action = AuditAction.APPROVE if approved else AuditAction.REJECT
    await audit_service.log_action(
        db,
        user_id=current_user.id,
        action=audit_action,
        entity_type=AuditEntity.ORDER,
        entity_id=str(order_id),
        changes={
            "action": "RETURN_INSPECTION",
            "approved": approved,
            "inspection_notes": notes,
            "inspected_by": current_user.id,
        },
        request=request,
    )
    
    return order


@router.post("/admin/orders/{order_id}/extend-delivery", response_model=OrderRead)
@require_permission(ORDER_MANAGE)
async def extend_order_delivery(
    request: Request,
    order_id: int,
    new_date: datetime,
    reason: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Admin: Extend expected delivery date.
    
    **Use Cases:**
    - Production delays
    - Supply chain issues
    - Custom work requiring more time
    
    Customer is notified of revised delivery date.
    """
    order_service = OrderService(db)

    order = await order_service.extend_delivery_date(
        order_id=order_id,
        new_date=new_date,
        changed_by_user_id=current_user.id,
        reason=reason,
    )

    # P0 FIX: Audit Log for Delivery Extension
    from app.audit.service import audit_service
    from app.audit.enums import AuditAction, AuditEntity

    await audit_service.log_action(
        db,
        user_id=current_user.id,
        action=AuditAction.UPDATE,
        entity_type=AuditEntity.ORDER,
        entity_id=str(order_id),
        changes={
            "action": "EXTEND_DELIVERY",
            "old_date": str(order.expected_delivery_date),
            "new_date": str(new_date),
            "reason": reason,
        },
        request=request,
    )

    return order
