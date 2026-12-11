"""
Checkout Service - SAFE VERSION

Atomic checkout with stock reservation using row-level locking.
All operations run within a single transaction boundary controlled by caller.

CRITICAL: This service NEVER commits - caller controls transaction.
"""

from decimal import Decimal
from typing import Dict, Optional, List
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
import logging

from app.orders.models import Order, OrderItem
from app.orders.enums import OrderStatus, PaymentMethod
from app.orders.pricing import PricingEngine
from app.orders.state_machine import OrderStateMachine
from app.orders.payment_service import payment_gateway_service
from app.core.exceptions import BusinessRuleViolation, InsufficientStockError
from app.core.config import settings
from app.products.stock_service import StockService
from app.orders.availability import is_purchasable

logger = logging.getLogger(__name__)


class CheckoutService:
    """
    Atomic checkout service with stock reservation.

    Transaction Boundary:
    - Caller (route handler) controls commit/rollback
    - This service NEVER commits

    Flow:
    1. Validate cart not empty
    2. Update shipping details
    3. LOCK and RESERVE stock (critical section)
    4. Revalidate prices
    5. Transition to PENDING_PAYMENT
    6. Create payment gateway order
    """

    def __init__(self, db: AsyncSession):
        self.db = db
        self.state_machine = OrderStateMachine(db)
        self.stock_service = StockService(db)

    async def initiate_checkout(
        self,
        user_id: int,
        shipping_details: Dict,
    ) -> Dict:
        """
        Initiate atomic checkout with stock reservation.

        Steps:
        1. Fetch cart
        2. Update shipping
        3. RESERVE stock (with locking)
        4. Revalidate prices
        5. Transition state
        6. Create payment

        Transaction:
            Does NOT commit - caller must commit
            If any step fails, caller must rollback

        Raises:
            BusinessRuleViolation: Validation failed
            InsufficientStockError: Stock unavailable
        """
        # 1. Fetch cart with items
        cart = await self._get_cart_with_items(user_id)

        if not cart or not cart.items:
            raise BusinessRuleViolation("Cannot checkout an empty cart")

        # 2. Update shipping details
        self._update_shipping_details(cart, shipping_details)

        # 3. CRITICAL: Reserve stock with locking
        try:
            reservation_ids = await self._reserve_all_stock(cart)
            logger.info(
                f"Stock reserved for order {cart.id}: {reservation_ids}"
            )
        except InsufficientStockError as e:
            # Transaction will rollback in caller
            logger.warning(f"Stock reservation failed: {e}")
            raise BusinessRuleViolation(f"Stock unavailable: {e}")

        # 4. Revalidate prices (after stock locked)
        await self._revalidate_pricing(cart)

        # 5. Transition state
        await self.state_machine.transition(
            order_id=cart.id,
            to_status=OrderStatus.PENDING_PAYMENT,
            changed_by_user_id=user_id,
            reason="Checkout initiated with stock reservation",
        )

        # 6. Create payment
        if cart.payment_method == PaymentMethod.RAZORPAY:
            razorpay_data = await self._create_razorpay_order(cart)

            # Transaction will commit in caller
            return {
                "order_id": cart.id,
                "order_number": cart.order_number,
                "payment_method": "RAZORPAY",
                "amount": float(cart.total_amount),
                "status": "created",
                "razorpay_order_id": razorpay_data["id"],
                "razorpay_key": settings.KEY_ID,
                "reservation_expires_minutes": 30,
            }

        elif cart.payment_method == PaymentMethod.WALLET:
            return {
                "order_id": cart.id,
                "order_number": cart.order_number,
                "payment_method": "WALLET",
                "amount": float(cart.total_amount),
                "status": "ready_to_confirm",
            }

        raise BusinessRuleViolation(
            f"Unsupported payment method: {cart.payment_method}"
        )

    async def _get_cart_with_items(self, user_id: int) -> Order:
        """Fetch cart with eager-loaded items."""
        stmt = (
            select(Order)
            .where(
                Order.user_id == user_id,
                Order.status == OrderStatus.DRAFT,
            )
            .options(selectinload(Order.items))
        )
        result = await self.db.execute(stmt)
        return result.scalar_one_or_none()

    def _update_shipping_details(self, cart: Order, details: Dict) -> None:
        """Update cart with shipping information."""
        cart.shipping_address_line1 = details["line1"]
        cart.shipping_address_line2 = details.get("line2")
        cart.shipping_city = details["city"]
        cart.shipping_state = details["state"]
        cart.shipping_pincode = details["pincode"]
        cart.shipping_phone = details["phone"]
        cart.shipping_country = details.get("country", "India")
        self.db.add(cart)

    async def _reserve_all_stock(self, cart: Order) -> List[int]:
        """
        Reserve stock for all cart items using pessimistic locking.

        This will LOCK the stock rows until transaction commits.

        Returns:
            List of reservation IDs created

        Raises:
            InsufficientStockError: If any item has insufficient stock
        """
        reservation_ids = []

        for item in cart.items:
            if not item.variant_id:
                # No stock management for base products
                continue

            # This will LOCK the stock row until transaction commits
            reservation = await self.stock_service.reserve_stock(
                variant_id=item.variant_id,
                quantity=item.quantity,
                order_id=cart.id,
                user_id=cart.user_id,
                timeout_minutes=30,
            )

            reservation_ids.append(reservation.id)
            logger.debug(
                f"Reserved stock - Order: {cart.id}, "
                f"Variant: {item.variant_id}, "
                f"Qty: {item.quantity}, "
                f"Reservation: {reservation.id}"
            )

        return reservation_ids

    async def _revalidate_pricing(self, cart: Order) -> None:
        """
        Revalidate prices against current database values.

        NOTE: Stock checks NOT done here - already reserved!
        """
        from app.products.models import Product, ProductVariant

        for item in cart.items:
            # Fetch latest product
            product = await self.db.get(Product, item.product_id)
            if not is_purchasable(product):
                raise BusinessRuleViolation(
                    f"Product {item.product_id} no longer available"
                )

            # Fetch variant if applicable
            variant = None
            if item.variant_id:
                variant = await self.db.get(ProductVariant, item.variant_id)
                if not variant:
                    raise BusinessRuleViolation(
                        f"Variant {item.variant_id} no longer available"
                    )

            # Calculate fresh price
            new_unit_price = PricingEngine.calculate_item_unit_price(product, variant)

            # Update item (snapshot latest data)
            item.unit_price = new_unit_price
            item.total_price = new_unit_price * item.quantity
            item.product_name = product.name
            item.product_sku = variant.sku if variant else product.sku
            item.product_thumbnail_url = product.thumbnail_url
            self.db.add(item)

        # Recalculate order totals
        PricingEngine.recalculate_order_totals(cart, cart.items)
        self.db.add(cart)

    async def _create_razorpay_order(self, order: Order) -> Dict:
        """Create Razorpay payment order."""
        metadata = {
            "internal_order_id": str(order.id),
            "user_id": str(order.user_id),
            "order_number": order.order_number,
        }

        razorpay_order = await payment_gateway_service.create_order(
            amount=order.total_amount,
            receipt=order.order_number,
            metadata=metadata,
        )

        # Store Razorpay order ID
        order.razorpay_order_id = razorpay_order["id"]
        self.db.add(order)

        return razorpay_order
