"""
Checkout and Payment Routes
============================

Checkout workflow and payment processing endpoints.
Handles cart-to-order transitions with stock reservations.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import Optional

from app.core.db import get_session
from app.core.transaction import transactional
from app.core.ratelimit import rate_limit
from app.core.exceptions import InsufficientStockError, StockLockTimeoutError
from app.auth.dependencies import get_current_active_user
from app.core.tenant_context import get_vendor_id_from_context
from app.users.models import User
from app.orders.order_service import OrderService
from app.orders.checkout_service import CheckoutService
from app.orders.schemas import (
    CheckoutCreate,
    CheckoutModernCreate,
    OrderRead,
    ShippingAddressCreate,
    PaymentInitiationResponse,
    PaymentConfirmationRequest,
)
from app.orders.models import Order, OrderItem

router = APIRouter(prefix="/checkout", tags=["CUSTOMER - CHECKOUT"])


# ============================================================================
# CHECKOUT API (Modern Flow)
# ============================================================================


@router.post(
    "",
    response_model=PaymentInitiationResponse,
    dependencies=[Depends(rate_limit(5, 60))],
)
async def initiate_checkout(
    checkout_in: CheckoutModernCreate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """Transition cart to PENDING_PAYMENT and initiate Razorpay checkout."""
    try:
        async with transactional(db):
            checkout_service = CheckoutService(db)
            response = await checkout_service.initiate_checkout(
                user_id=current_user.id, 
                shipping_details=checkout_in.shipping_address.dict(),
                payment_method=checkout_in.payment_method
            )
            return response
    except InsufficientStockError as e:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Insufficient stock: {str(e)}",
        )
    except StockLockTimeoutError as e:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="High traffic. Please try again in a moment.",
        )


@router.post(
    "/retry/{order_id}",
    response_model=PaymentInitiationResponse,
    dependencies=[Depends(rate_limit(5, 60))],
)
async def retry_checkout(
    order_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """Retry checkout for a failed order and generate a new Razorpay session."""
    try:
        async with transactional(db):
            checkout_service = CheckoutService(db)
            response = await checkout_service.retry_checkout(
                order_id=order_id, user_id=current_user.id
            )
            return response
    except InsufficientStockError as e:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Insufficient stock: {str(e)}",
        )
    except StockLockTimeoutError as e:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="High traffic. Please try again in a moment.",
        )


# ============================================================================
# LEGACY CHECKOUT ENDPOINTS (For compatibility)
# ============================================================================


@router.post(
    "/direct", response_model=OrderRead, status_code=status.HTTP_201_CREATED
)
async def create_order_checkout_direct(
    checkout_data: CheckoutCreate,
    current_user: User = Depends(get_current_active_user),
    vendor_id: Optional[int] = Depends(get_vendor_id_from_context),
    db: AsyncSession = Depends(get_session),
):
    """Direct checkout (bypass cart). Legacy endpoint for compatibility."""
    order_service = OrderService(db)

    items_data = [
        {
            "product_id": item.product_id,
            "variant_id": item.variant_id,
            "quantity": item.quantity,
            "customization": item.customization,
            "is_customizable": bool(item.customization),
        }
        for item in checkout_data.items
    ]

    order = await order_service.create_order(
        user_id=current_user.id,
        user_type=current_user.user_type,
        vendor_id=vendor_id,
        payment_method=checkout_data.payment_method,
        items=items_data,
        shipping_address=checkout_data.shipping_address.dict(),
        customizations=None,
    )

    # P1.2: Load items via service layer
    order_with_items = await order_service.get_order_with_items(order.id)
    if order_with_items:
        order.items = order_with_items.items

    return order


@router.post(
    "/{order_id}/initiate-payment", response_model=PaymentInitiationResponse
)
async def initiate_payment_legacy(
    order_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """Initiate payment for an existing order (legacy endpoint)."""
    order_service = OrderService(db)

    # P1.2: Use service layer for order lookup
    order = await order_service.get_order_by_id(order_id)

    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Order not found"
        )

    if order.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to access this order",
        )

    payment_details = await order_service.initiate_payment(order_id, current_user.id)

    return PaymentInitiationResponse(
        order_id=order.id, order_number=order.order_number, **payment_details
    )


@router.post("/{order_id}/confirm-payment", response_model=OrderRead)
async def confirm_payment_legacy(
    order_id: int,
    payment_data: PaymentConfirmationRequest,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """Confirm payment for an existing order (legacy endpoint)."""
    async with transactional(db):
        order_service = OrderService(db)

        # P1.2: Use service layer for order lookup
        order = await order_service.get_order_by_id(order_id)

        if not order:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Order not found"
            )

        if order.user_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to access this order",
            )

        payment_details = {}
        if payment_data.razorpay_payment_id:
            payment_details["razorpay_payment_id"] = payment_data.razorpay_payment_id
            payment_details["razorpay_signature"] = payment_data.razorpay_signature

        await order_service.confirm_payment(
            order_id, current_user.id, **payment_details
        )

        # Reload with items eagerly loaded so FastAPI can serialize OrderRead.items
        order_with_items = await order_service.get_order_with_items(order_id)
        if not order_with_items:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Order not found after confirmation"
            )

        return order_with_items
