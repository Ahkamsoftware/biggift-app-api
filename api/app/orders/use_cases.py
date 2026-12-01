"""
Order Placement Use Cases - SAFE VERSION

Atomic order placement with complete rollback on failure.
All use cases ensure consistent state or complete rollback.

CRITICAL: Use these use cases wrapped in transactional() context.
"""

from typing import Dict, List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from datetime import datetime
import logging

from app.orders.models import Order, OrderItem
from app.orders.enums import OrderStatus, PaymentStatus
from app.orders.cart_service_safe import CartService
from app.orders.checkout_service import CheckoutService
from app.orders.state_machine import OrderStateMachine
from app.products.stock_service import StockService
from app.core.exceptions import (
    BusinessRuleViolation,
    InsufficientStockError,
)

logger = logging.getLogger(__name__)


class OrderPlacementUseCase:
    """
    Use case for atomic order placement.

    Orchestrates:
    - Cart → Checkout → Payment → Order Confirmation

    Guarantees:
    - All operations in single transaction
    - Stock reserved with locking
    - Complete rollback on any failure
    """

    def __init__(self, db: AsyncSession):
        self.db = db
        self.cart_service = CartService(db)
        self.checkout_service = CheckoutService(db)
        self.stock_service = StockService(db)
        self.state_machine = OrderStateMachine(db)

    async def initiate_checkout_with_reservation(
        self,
        user_id: int,
        shipping_details: Dict,
    ) -> Dict:
        """
        Checkout with atomic stock reservation.

        Flow:
        1. Validate cart
        2. Reserve stock (LOCK rows)
        3. Update shipping
        4. Revalidate prices
        5. Create payment

        Transaction:
            Must be called within transactional() context.
            Does NOT commit - caller must commit.

        Returns:
            Payment data for frontend

        Raises:
            BusinessRuleViolation: Validation failed
            InsufficientStockError: Stock unavailable
        """
        logger.info(f"Initiating checkout for user {user_id}")

        # Use checkout service which handles stock reservation
        result = await self.checkout_service.initiate_checkout(
            user_id=user_id,
            shipping_details=shipping_details,
        )

        logger.info(f"Checkout complete for user {user_id}, order {result['order_id']}")

        return result

    async def confirm_payment_and_reserve_stock(
        self,
        order_id: int,
        payment_id: str,
        payment_signature: Optional[str] = None,
    ) -> Order:
        """
        Confirm payment and finalize stock reservations.

        Called after successful payment callback.

        Flow:
        1. Verify order exists and is PENDING_PAYMENT
        2. Update payment details
        3. Confirm all stock reservations
        4. Transition to PAYMENT_CONFIRMED

        Transaction:
            Must be called within transactional() context.
            Does NOT commit - caller must commit.

        Returns:
            Updated Order

        Raises:
            BusinessRuleViolation: Invalid state
        """
        # Fetch order
        order = await self.db.get(Order, order_id)
        if not order:
            raise BusinessRuleViolation(f"Order {order_id} not found")

        if order.status != OrderStatus.PENDING_PAYMENT:
            raise BusinessRuleViolation(
                f"Cannot confirm payment for order in {order.status} status"
            )

        # Update payment details
        order.payment_id = payment_id
        order.payment_signature = payment_signature
        order.payment_status = PaymentStatus.CAPTURED
        order.paid_at = datetime.utcnow()
        self.db.add(order)

        # Confirm all stock reservations
        from app.products.models import StockReservation
        from sqlalchemy import select

        result = await self.db.execute(
            select(StockReservation).where(StockReservation.order_id == order_id)
        )
        reservations = result.scalars().all()

        for reservation in reservations:
            await self.stock_service.confirm_reservation(reservation.id)
            logger.info(f"Confirmed reservation {reservation.id} for order {order_id}")

        # Transition state
        await self.state_machine.transition(
            order_id=order_id,
            to_status=OrderStatus.PAYMENT_CONFIRMED,
            changed_by_user_id=order.user_id,
            reason="Payment confirmed, stock reservations finalized",
        )

        logger.info(f"Order {order_id} payment confirmed")

        return order

    async def cancel_order_and_release_stock(
        self,
        order_id: int,
        reason: str,
        user_id: int,
    ) -> Order:
        """
        Cancel order and release stock reservations.

        Flow:
        1. Verify order can be cancelled
        2. Release all stock reservations
        3. Transition to CANCELLED

        Transaction:
            Must be called within transactional() context.
            Does NOT commit - caller must commit.

        Returns:
            Updated Order

        Raises:
            BusinessRuleViolation: Cannot cancel order
        """
        order = await self.db.get(Order, order_id)
        if not order:
            raise BusinessRuleViolation(f"Order {order_id} not found")

        # Check if order can be cancelled
        cancellable_statuses = [
            OrderStatus.DRAFT,
            OrderStatus.PENDING_PAYMENT,
            OrderStatus.PAYMENT_CONFIRMED,
        ]

        if order.status not in cancellable_statuses:
            raise BusinessRuleViolation(f"Cannot cancel order in {order.status} status")

        # Release all stock reservations
        from app.products.models import StockReservation
        from sqlalchemy import select

        result = await self.db.execute(
            select(StockReservation).where(StockReservation.order_id == order_id)
        )
        reservations = result.scalars().all()

        for reservation in reservations:
            await self.stock_service.release_reservation(
                reservation_id=reservation.id,
                reason=reason,
            )
            logger.info(f"Released reservation {reservation.id} for order {order_id}")

        # Transition state
        await self.state_machine.transition(
            order_id=order_id,
            to_status=OrderStatus.CANCELLED,
            changed_by_user_id=user_id,
            reason=reason,
        )

        logger.info(f"Order {order_id} cancelled: {reason}")

        return order

    async def handle_payment_failure(
        self,
        order_id: int,
        failure_reason: str,
    ) -> Order:
        """
        Handle payment failure - release stock reservations.

        Flow:
        1. Release all stock reservations
        2. Transition to PAYMENT_FAILED

        Transaction:
            Must be called within transactional() context.
            Does NOT commit - caller must commit.

        Returns:
            Updated Order
        """
        order = await self.db.get(Order, order_id)
        if not order:
            raise BusinessRuleViolation(f"Order {order_id} not found")

        # Release all stock reservations
        from app.products.models import StockReservation
        from sqlalchemy import select

        result = await self.db.execute(
            select(StockReservation).where(StockReservation.order_id == order_id)
        )
        reservations = result.scalars().all()

        for reservation in reservations:
            await self.stock_service.release_reservation(
                reservation_id=reservation.id,
                reason=f"Payment failed: {failure_reason}",
            )
            logger.info(f"Released reservation {reservation.id} due to payment failure")

        # Transition state
        await self.state_machine.transition(
            order_id=order_id,
            to_status=OrderStatus.PAYMENT_FAILED,
            changed_by_user_id=order.user_id,
            reason=failure_reason,
        )

        logger.warning(f"Order {order_id} payment failed: {failure_reason}")

        return order


class DirectOrderPlacementUseCase:
    """
    Direct order creation with stock reservation (bypassing cart).

    Used for:
    - B2B orders
    - Admin orders
    - Wholesale orders
    """

    def __init__(self, db: AsyncSession):
        self.db = db
        self.stock_service = StockService(db)
        self.state_machine = OrderStateMachine(db)

    async def create_order_with_items(
        self,
        user_id: int,
        items: List[
            Dict
        ],  # [{"product_id": int, "variant_id": int, "quantity": int}, ...]
        shipping_details: Dict,
        payment_method: str = "RAZORPAY",
    ) -> Order:
        """
        Create order directly with stock reservation.

        Flow:
        1. Create Order
        2. Reserve stock for all items (with locking)
        3. Create OrderItems
        4. Calculate totals

        Transaction:
            Must be called within transactional() context.
            Does NOT commit - caller must commit.

        Returns:
            Created Order with stock reserved

        Raises:
            InsufficientStockError: Stock unavailable
            BusinessRuleViolation: Validation failed
        """
        from app.products.models import Product, ProductVariant
        from app.orders.order_service import OrderService
        from app.orders.pricing import PricingEngine

        order_service = OrderService(self.db)
        order_number = await order_service._generate_order_number()

        # Create order
        order = Order(
            order_number=order_number,
            user_id=user_id,
            status=OrderStatus.PENDING_PAYMENT,
            payment_method=payment_method,
            payment_status=PaymentStatus.PENDING,
            shipping_address_line1=shipping_details["line1"],
            shipping_address_line2=shipping_details.get("line2"),
            shipping_city=shipping_details["city"],
            shipping_state=shipping_details["state"],
            shipping_pincode=shipping_details["pincode"],
            shipping_phone=shipping_details["phone"],
        )
        self.db.add(order)
        await self.db.flush()  # Get order.id

        # Reserve stock for all items (locks rows)
        stock_items = [
            {"variant_id": item["variant_id"], "quantity": item["quantity"]}
            for item in items
            if item.get("variant_id")
        ]

        if stock_items:
            reservations = await self.stock_service.reserve_multiple(
                items=stock_items,
                order_id=order.id,
                user_id=user_id,
            )
            logger.info(
                f"Reserved stock for {len(reservations)} items in order {order.id}"
            )

        # Create order items
        order_items = []
        for item_data in items:
            product = await self.db.get(Product, item_data["product_id"])
            if not product:
                raise BusinessRuleViolation(
                    f"Product {item_data['product_id']} not found"
                )

            variant = None
            if item_data.get("variant_id"):
                variant = await self.db.get(ProductVariant, item_data["variant_id"])

            unit_price = PricingEngine.calculate_item_unit_price(product, variant)

            order_item = OrderItem(
                order_id=order.id,
                product_id=product.id,
                product_name=product.name,
                product_sku=variant.sku if variant else product.sku,
                variant_id=item_data.get("variant_id"),
                quantity=item_data["quantity"],
                unit_price=unit_price,
                total_price=unit_price * item_data["quantity"],
            )
            self.db.add(order_item)
            order_items.append(order_item)

        await self.db.flush()

        # Calculate totals
        PricingEngine.recalculate_order_totals(order, order_items)
        self.db.add(order)

        logger.info(f"Created direct order {order.id} with {len(order_items)} items")

        return order
