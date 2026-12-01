"""
Example Routes - SAFE VERSION

Production-ready routes using transactional wrapper and atomic operations.
All routes ensure complete rollback on failure.

COPY THESE PATTERNS TO YOUR EXISTING ROUTES.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from pydantic import BaseModel
from typing import List, Optional, Dict
import logging

from app.core.db import get_session
from app.core.transaction import transactional
from app.auth.dependencies import get_current_active_user
from app.users.models import User
from app.orders.cart_service_safe import CartService
from app.orders.use_cases import OrderPlacementUseCase
from app.core.exceptions import (
    BusinessRuleViolation,
    InsufficientStockError,
    StockLockTimeoutError,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/orders", tags=["orders-safe"])


# ============================================================================
# Request/Response Schemas
# ============================================================================


class AddItemRequest(BaseModel):
    product_id: int
    quantity: int
    variant_id: Optional[int] = None
    customization_data: Optional[Dict] = None


class UpdateItemRequest(BaseModel):
    quantity: Optional[int] = None
    customization_data: Optional[Dict] = None


class ShippingDetails(BaseModel):
    line1: str
    line2: Optional[str] = None
    city: str
    state: str
    pincode: str
    phone: str
    country: str = "India"


class CheckoutRequest(BaseModel):
    shipping: ShippingDetails


class CheckoutResponse(BaseModel):
    order_id: int
    order_number: str
    payment_method: str
    amount: float
    status: str
    razorpay_order_id: Optional[str] = None
    razorpay_key: Optional[str] = None
    reservation_expires_minutes: Optional[int] = None


class PaymentConfirmRequest(BaseModel):
    payment_id: str
    payment_signature: Optional[str] = None


# ============================================================================
# Cart Routes (with transactions)
# ============================================================================


@router.post("/cart/items")
async def add_item_to_cart(
    request: AddItemRequest,
    user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Add item to cart within atomic transaction.

    Transaction:
    - All operations run atomically
    - Rollback on any error
    """
    try:
        async with transactional(db):
            cart_service = CartService(db)

            item = await cart_service.add_item(
                user_id=user.id,
                product_id=request.product_id,
                quantity=request.quantity,
                variant_id=request.variant_id,
                customization_data=request.customization_data,
            )

            # Commit happens automatically

            return {
                "message": "Item added to cart",
                "item_id": item.id,
                "quantity": item.quantity,
                "unit_price": float(item.unit_price),
                "total_price": float(item.total_price),
            }

    except BusinessRuleViolation as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    except Exception as e:
        logger.error(f"Failed to add item to cart: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to add item to cart",
        )


@router.patch("/cart/items/{item_id}")
async def update_cart_item(
    item_id: int,
    request: UpdateItemRequest,
    user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Update cart item within atomic transaction.
    """
    try:
        async with transactional(db):
            cart_service = CartService(db)

            item = await cart_service.update_item(
                user_id=user.id,
                item_id=item_id,
                quantity=request.quantity,
                customization_data=request.customization_data,
            )

            return {
                "message": "Item updated",
                "item_id": item.id,
                "quantity": item.quantity,
                "total_price": float(item.total_price),
            }

    except BusinessRuleViolation as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    except Exception as e:
        logger.error(f"Failed to update cart item: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to update cart item",
        )


@router.delete("/cart/items/{item_id}")
async def remove_cart_item(
    item_id: int,
    user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Remove item from cart within atomic transaction.
    """
    try:
        async with transactional(db):
            cart_service = CartService(db)

            await cart_service.remove_item(
                user_id=user.id,
                item_id=item_id,
            )

            return {"message": "Item removed from cart"}

    except BusinessRuleViolation as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    except Exception as e:
        logger.error(f"Failed to remove cart item: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to remove cart item",
        )


# ============================================================================
# Checkout Routes (with stock reservation)
# ============================================================================


@router.post("/checkout", response_model=CheckoutResponse)
async def checkout_cart(
    request: CheckoutRequest,
    user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    ATOMIC CHECKOUT with stock reservation.

    Transaction boundary:
    - All operations in single transaction
    - Stock locked with SELECT FOR UPDATE
    - Complete rollback on any failure

    Steps:
    1. Validate cart
    2. RESERVE STOCK (with locking)
    3. Update shipping
    4. Create payment

    Returns:
        Payment details for frontend

    Errors:
        400: Validation failed (empty cart, invalid shipping)
        409: Insufficient stock
        500: System error
    """
    try:
        async with transactional(db):
            # Create use case
            use_case = OrderPlacementUseCase(db)

            # Initiate checkout with stock reservation
            result = await use_case.initiate_checkout_with_reservation(
                user_id=user.id,
                shipping_details=request.shipping.dict(),
            )

            # If we reach here, transaction commits automatically
            logger.info(
                f"Checkout successful: user_id={user.id}, "
                f"order_id={result['order_id']}"
            )

            return CheckoutResponse(**result)

    except InsufficientStockError as e:
        # Stock unavailable - specific error
        logger.warning(f"Checkout failed - insufficient stock: {e}")
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(e),
        )

    except StockLockTimeoutError as e:
        # High contention - user should retry
        logger.warning(f"Checkout failed - lock timeout: {e}")
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="High transaction volume. Please try again.",
        )

    except BusinessRuleViolation as e:
        # Business logic error
        logger.warning(f"Checkout failed - business rule: {e}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )

    except Exception as e:
        # Unexpected error - transaction rolled back
        logger.error(f"Checkout failed: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Checkout failed. Please try again.",
        )


# ============================================================================
# Payment Callback Routes
# ============================================================================


@router.post("/orders/{order_id}/confirm-payment")
async def confirm_payment(
    order_id: int,
    request: PaymentConfirmRequest,
    user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Confirm payment and finalize stock reservations.

    Called after successful Razorpay payment.

    Transaction:
    - Confirm all stock reservations
    - Update order status
    - Rollback on any error
    """
    try:
        async with transactional(db):
            use_case = OrderPlacementUseCase(db)

            order = await use_case.confirm_payment_and_reserve_stock(
                order_id=order_id,
                payment_id=request.payment_id,
                payment_signature=request.payment_signature,
            )

            logger.info(f"Payment confirmed: order_id={order_id}")

            return {
                "message": "Payment confirmed successfully",
                "order_id": order.id,
                "order_number": order.order_number,
                "status": order.status.value,
            }

    except BusinessRuleViolation as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    except Exception as e:
        logger.error(f"Payment confirmation failed: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Payment confirmation failed",
        )


@router.post("/orders/{order_id}/handle-payment-failure")
async def handle_payment_failure(
    order_id: int,
    failure_reason: str,
    user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Handle payment failure - release stock reservations.

    Transaction:
    - Release all stock reservations
    - Update order status
    - Rollback on error
    """
    try:
        async with transactional(db):
            use_case = OrderPlacementUseCase(db)

            order = await use_case.handle_payment_failure(
                order_id=order_id,
                failure_reason=failure_reason,
            )

            logger.info(f"Payment failure handled: order_id={order_id}")

            return {
                "message": "Payment failure handled, stock released",
                "order_id": order.id,
                "order_number": order.order_number,
                "status": order.status.value,
            }

    except Exception as e:
        logger.error(f"Failed to handle payment failure: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to handle payment failure",
        )


# ============================================================================
# Order Cancellation
# ============================================================================


@router.post("/orders/{order_id}/cancel")
async def cancel_order(
    order_id: int,
    reason: str,
    user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Cancel order and release stock reservations.

    Transaction:
    - Release all stock reservations
    - Update order status
    - Rollback on error
    """
    try:
        async with transactional(db):
            use_case = OrderPlacementUseCase(db)

            order = await use_case.cancel_order_and_release_stock(
                order_id=order_id,
                reason=reason,
                user_id=user.id,
            )

            logger.info(f"Order cancelled: order_id={order_id}, reason={reason}")

            return {
                "message": "Order cancelled successfully",
                "order_id": order.id,
                "order_number": order.order_number,
                "status": order.status.value,
            }

    except BusinessRuleViolation as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    except Exception as e:
        logger.error(f"Order cancellation failed: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Order cancellation failed",
        )


# ============================================================================
# Usage Example for Direct Order Creation
# ============================================================================


class DirectOrderItem(BaseModel):
    product_id: int
    variant_id: Optional[int] = None
    quantity: int


class DirectOrderRequest(BaseModel):
    items: List[DirectOrderItem]
    shipping: ShippingDetails
    payment_method: str = "RAZORPAY"


@router.post("/orders/direct")
async def create_direct_order(
    request: DirectOrderRequest,
    user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Create order directly (bypass cart) with stock reservation.

    Used for:
    - B2B orders
    - Admin orders
    - Wholesale orders

    Transaction:
    - Create order
    - Reserve stock atomically
    - Rollback on failure
    """
    try:
        async with transactional(db):
            from app.orders.use_cases import DirectOrderPlacementUseCase

            use_case = DirectOrderPlacementUseCase(db)

            order = await use_case.create_order_with_items(
                user_id=user.id,
                items=[item.dict() for item in request.items],
                shipping_details=request.shipping.dict(),
                payment_method=request.payment_method,
            )

            logger.info(f"Direct order created: order_id={order.id}")

            return {
                "message": "Order created successfully",
                "order_id": order.id,
                "order_number": order.order_number,
                "total_amount": float(order.total_amount),
                "status": order.status.value,
            }

    except InsufficientStockError as e:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(e),
        )

    except BusinessRuleViolation as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))

    except Exception as e:
        logger.error(f"Direct order creation failed: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Order creation failed",
        )
