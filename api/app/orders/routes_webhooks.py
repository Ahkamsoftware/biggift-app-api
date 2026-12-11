"""
Webhook Routes
==============

Payment gateway webhook handlers and webhook audit endpoints.

SECURITY NOTE (P0.2):
These endpoints should ideally be isolated into a separate microservice
or at minimum use dedicated authentication for webhook sources.
See ARCHITECTURE_IMPLEMENTATION_PLAN.md → P0.2 for migration path.
"""

from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List, Optional

from app.core.db import get_session
from app.core.ratelimit import rate_limit
from app.rbac.dependencies import require_permission
from app.auth.dependencies import get_current_active_user
from app.users.models import User
from app.orders.webhook_handler import PaymentWebhookHandler
from app.orders.payment_service import payment_gateway_service
from app.orders.order_service import OrderService
from app.orders.models import Order, WebhookLog
from app.orders.cleanup import CleanupService
from app.core.permissions import ORDER_VIEW_ALL, ORDER_MANAGE

router = APIRouter()


# ============================================================================
# WEBHOOK HANDLERS
# ============================================================================


@router.post("/webhooks/razorpay", dependencies=[Depends(rate_limit(100, 60))])
async def razorpay_webhook(request: Request, db: AsyncSession = Depends(get_session)):
    """
    Handle Razorpay payment notifications.
    
    **Security:**
    - Verifies webhook signature (HMAC-SHA256)
    - Checks IP allowlist (Razorpay servers only)
    - Prevents replay attacks via idempotency
    
    **Rate Limit:** 100 requests per minute (payment gateway bursts)
    
    **Supported Events:**
    - payment.authorized → Move to PAYMENT_CONFIRMED
    - payment.failed → Move to PAYMENT_FAILED
    - order.paid → Alternate payment confirmation
    
    NOTE: This endpoint bypasses standard authentication.
    Per P0.2 requirements, should be isolated or use dedicated auth.
    """
    signature = request.headers.get("X-Razorpay-Signature")
    if not signature:
        raise HTTPException(status_code=400, detail="Missing Razorpay signature")

    payload = await request.body()
    handler = PaymentWebhookHandler(db)

    # Pass client host for IP hardening check
    client_ip = request.client.host if request.client else "unknown"
    success = await handler.handle_webhook(payload, signature, client_ip=client_ip)
    
    if not success:
        raise HTTPException(status_code=400, detail="Invalid signature")

    return {"status": "ok"}


# ============================================================================
# WEBHOOK AUDIT & RECONCILIATION (Admin Only)
# ============================================================================


@router.get("/admin/payments/webhook-logs", response_model=List[dict])
@require_permission(ORDER_VIEW_ALL)
async def get_webhook_audit_logs(
    event_type: Optional[str] = None,
    order_id: Optional[int] = None,
    limit: int = 50,
    offset: int = 0,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_active_user),
):
    """
    Admin: View raw webhook audit logs for troubleshooting.
    
    **Filters:**
    - event_type: Filter by Razorpay event (payment.authorized, payment.failed, etc.)
    - order_id: View all webhooks for a specific order
    
    **Use Cases:**
    - Debugging payment issues
    - Investigating webhook delivery failures
    - Compliance audits
    """
    # P1.2: Use service layer for webhook logs
    order_service = OrderService(db)
    logs = await order_service.get_webhook_logs(
        event_type=event_type, order_id=order_id, limit=limit, offset=offset
    )
    
    return [
        {
            "id": log.id,
            "event_type": log.event_type,
            "order_id": log.order_id,
            "payload": log.payload,
            "signature_valid": log.signature_valid,
            "created_at": log.created_at,
        }
        for log in logs
    ]


@router.post("/admin/orders/{order_id}/reconcile")
@require_permission(ORDER_MANAGE)
async def manual_order_reconcile(
    order_id: int,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Admin: Force a manual reconciliation of a single order with the payment gateway.
    
    **Use Cases:**
    - Customer reports successful payment but order stuck in PENDING_PAYMENT
    - Webhook delivery failed (network issue, service downtime)
    - Gateway reported paid but webhook never arrived
    
    **Actions:**
    1. Fetches order status directly from Razorpay API
    2. If paid: transitions order to PAYMENT_CONFIRMED
    3. If unpaid: returns current gateway status
    4. Creates audit log for manual intervention
    
    **P0 Fix:** Adds audit logging for compliance tracking
    """
    cleanup = CleanupService(db)
    order_service = OrderService(db)

    # Find the order (P1.2: Use service layer)
    order = await order_service.get_order_by_id(order_id)

    if not order:
        raise HTTPException(status_code=404, detail="Order not found")

    if not order.razorpay_order_id:
        raise HTTPException(
            status_code=400, detail="Order has no associated gateway ID"
        )

    # Poll the payment gateway directly
    try:
        gateway_status = await payment_gateway_service.get_order_status(
            order.razorpay_order_id
        )
        
        if gateway_status == "paid":
            await cleanup._recover_order(order)
            await db.commit()
            
            # P0 FIX: Add audit log for manual reconciliation
            from app.audit.service import audit_service
            from app.audit.enums import AuditAction, AuditEntity
            
            await audit_service.log_action(
                db,
                user_id=current_user.id,
                action=AuditAction.UPDATE,
                entity_type=AuditEntity.ORDER,
                entity_id=str(order_id),
                changes={
                    "action": "MANUAL_RECONCILIATION",
                    "gateway_status": gateway_status,
                    "razorpay_order_id": order.razorpay_order_id,
                    "reconciled_by": current_user.id,
                    "admin_user": current_user.email,
                    "result": "RECOVERED",
                },
                request=request,
            )
            
            return {"status": "recovered", "detail": "Order moved to PAYMENT_CONFIRMED"}
        else:
            return {
                "status": "unpaid",
                "gateway_status": gateway_status,
                "detail": f"Gateway reports order is: {gateway_status}",
            }
    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"Gateway reconciliation failed: {str(e)}"
        )
