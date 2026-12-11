"""
Customer Order Routes
=====================

Customer-facing order management endpoints.
Allows customers to view their orders and order history.
"""

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List, Optional

from app.core.db import get_session
from app.core.transaction import transactional
from app.core.pagination import PaginatedParams, PaginatedResponse
from app.auth.dependencies import get_current_active_user
from app.rbac.dependencies import require_ownership
from app.users.models import User
from app.orders.order_service import OrderService
from app.orders.schemas import (
    OrderRead,
    OrderStateHistoryRead,
    OrderCancelRequest,
    OrderReturnCreate,
    OrderReturnRequestRead,
)
from app.orders.models import Order, OrderItem, OrderStateHistory

router = APIRouter(prefix="/orders", tags=["CUSTOMER - ORDERS"])


@router.get("/me", response_model=PaginatedResponse[OrderRead])
async def get_my_orders(
    params: PaginatedParams = Depends(),
    status_filter: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """Get current user's orders with standardized pagination and filtering."""
    order_service = OrderService(db)
    return await order_service.list_user_orders(
        user_id=current_user.id, params=params, status_filter=status_filter
    )


@router.get("/{order_id}", response_model=OrderRead)
async def get_order_details(
    order: Order = Depends(require_ownership(Order, "order_id")),
    db: AsyncSession = Depends(get_session),
):
    """Get order details by ID with ownership verification."""
    # P1.2: Load items via service layer
    order_service = OrderService(db)
    order_with_items = await order_service.get_order_with_items(order.id)

    if order_with_items:
        order.items = order_with_items.items

    return order


@router.get("/{order_id}/history", response_model=List[OrderStateHistoryRead])
async def get_order_history(
    order: Order = Depends(require_ownership(Order, "order_id")),
    db: AsyncSession = Depends(get_session),
):
    """Get order status transition history with ownership verification."""
    # P1.2: Use service layer for history query
    order_service = OrderService(db)
    history = await order_service.get_order_history(order.id)

    return history


@router.get("/{order_id}/invoice")
async def get_order_invoice(
    order: Order = Depends(require_ownership(Order, "order_id")),
    db: AsyncSession = Depends(get_session),
):
    """
    Download the PDF invoice for an order.
    """
    from app.orders.invoice_service import InvoiceService
    from fastapi import Response

    invoice_service = InvoiceService(db)
    pdf_content = await invoice_service.generate_invoice_pdf(order.id)
    
    return Response(
        content=pdf_content,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f"attachment; filename=invoice-{order.order_number}.pdf"
        }
    )


@router.post("/{order_id}/cancel", response_model=OrderRead)
async def cancel_order(
    request: OrderCancelRequest,
    order: Order = Depends(require_ownership(Order, "order_id")),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Customer-initiated order cancellation.
    Only allowed for orders in pre-processing states.
    Restores stock automatically.
    """
    order_service = OrderService(db)
    async with transactional(db):
        cancelled = await order_service.cancel_order(
            order_id=order.id, user_id=current_user.id, reason=request.reason
        )
    return cancelled


@router.post("/{order_id}/return", response_model=OrderReturnRequestRead)
async def request_return(
    request: OrderReturnCreate,
    order: Order = Depends(require_ownership(Order, "order_id")),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Customer-initiated return request.
    Only allowed for orders in DELIVERED status.
    Transition order to RETURN_REQUESTED.
    """
    order_service = OrderService(db)
    async with transactional(db):
        return_request = await order_service.submit_return_request(
            order_id=order.id,
            user_id=current_user.id,
            reason=request.reason,
            description=request.description,
            proof_media_urls=request.proof_media_urls,
        )
    return return_request
