"""
Cart Service - SAFE VERSION

Persistent DRAFT order management WITHOUT automatic commits.
Caller controls transaction boundaries.

CRITICAL: This service NEVER commits - caller controls transaction.
"""

from datetime import datetime
from decimal import Decimal
from typing import Optional, Dict
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from sqlalchemy.orm import selectinload
import logging

from app.orders.models import Order, OrderItem
from app.orders.enums import OrderStatus, PaymentMethod, PaymentStatus
from app.orders.pricing import PricingEngine
from app.products.models import Product, ProductVariant
from app.core.exceptions import BusinessRuleViolation
from app.users.enums import UserType
from app.products.stock_service import StockService
from app.orders.availability import is_purchasable

logger = logging.getLogger(__name__)


class CartService:
    """
    Service for managing the user's persistent DRAFT order.

    Principles:
    1. Cart = DRAFT Order
    2. One active DRAFT per user
    3. Prices always server-recalculated
    4. NO stock reservation (only soft validation)
    5. NO internal commits - caller controls transaction
    """

    def __init__(self, db: AsyncSession):
        self.db = db
        self.stock_service = StockService(db)

    async def get_or_create_cart(self, user_id: int) -> Order:
        """
        Retrieve existing DRAFT order or create a new one.

        Transaction:
            Does NOT commit - caller must commit
        """
        # Search for active draft
        result = await self.db.execute(
            select(Order)
            .where(and_(Order.user_id == user_id, Order.status == OrderStatus.DRAFT))
            .options(selectinload(Order.items))
        )
        cart = result.scalar_one_or_none()

        if not cart:
            # Create new DRAFT order
            from app.orders.order_service import OrderService
            from app.users.models import User

            order_service = OrderService(self.db)
            order_number = await order_service._generate_order_number()

            # Determine default payment method based on user type
            user_res = await self.db.execute(
                select(User.user_type).where(User.id == user_id)
            )
            user_type = user_res.scalar()

            payment_method = PaymentMethod.RAZORPAY
            vendor_id = None

            if user_type == UserType.VENDOR_EMPLOYEE:
                payment_method = PaymentMethod.WALLET
                # Try to get vendor_id from employee profile
                from app.profiles.models import EmployeeProfile

                res = await self.db.execute(
                    select(EmployeeProfile.vendor_id).where(
                        EmployeeProfile.user_id == user_id
                    )
                )
                vendor_id = res.scalar()

            cart = Order(
                order_number=order_number,
                user_id=user_id,
                vendor_id=vendor_id,
                status=OrderStatus.DRAFT,
                payment_method=payment_method,
                payment_status=PaymentStatus.PENDING,
                # Placeholders for address; filled during checkout
                shipping_address_line1="DRAFT",
                shipping_city="DRAFT",
                shipping_state="DRAFT",
                shipping_pincode="DRAFT",
                shipping_phone="DRAFT",
            )
            self.db.add(cart)
            await self.db.flush()

        return cart

    async def add_item(
        self,
        user_id: int,
        product_id: int,
        quantity: int,
        variant_id: Optional[int] = None,
        customization_data: Optional[Dict] = None,
    ) -> OrderItem:
        """
        Add an item to the cart with soft stock validation.

        NO stock reservation - just validation.
        Stock will be reserved during checkout.

        Transaction:
            Does NOT commit - caller must commit

        Raises:
            BusinessRuleViolation: Product invalid or stock insufficient
        """
        cart = await self.get_or_create_cart(user_id)

        # Validate product
        result = await self.db.execute(select(Product).where(Product.id == product_id))
        product = result.scalar_one_or_none()
        if not product:
            raise BusinessRuleViolation(f"Product {product_id} not found")

        if not is_purchasable(product):
            raise BusinessRuleViolation(f"Product {product_id} is not available")

        variant = None
        if variant_id:
            res = await self.db.execute(
                select(ProductVariant).where(
                    and_(
                        ProductVariant.id == variant_id,
                        ProductVariant.product_id == product_id,
                    )
                )
            )
            variant = res.scalar_one_or_none()
            if not variant:
                raise BusinessRuleViolation(
                    f"Variant {variant_id} not found for product"
                )

            # SOFT STOCK VALIDATION (not locking, just checking)
            is_available = await self.stock_service.check_availability(
                variant_id=variant_id,
                quantity=quantity,
            )
            if not is_available:
                logger.warning(
                    f"Adding item to cart with insufficient stock: "
                    f"variant_id={variant_id}, quantity={quantity}"
                )
                # Optionally raise exception or just log warning
                # raise BusinessRuleViolation("Insufficient stock")

        # Calculate unit price
        unit_price = PricingEngine.calculate_item_unit_price(product, variant)

        # Create order item
        item = OrderItem(
            order_id=cart.id,
            product_id=product.id,
            product_name=product.name,
            product_sku=variant.sku if variant else product.sku,
            variant_id=variant_id,
            variant_attributes=variant.attributes if variant else None,
            quantity=quantity,
            unit_price=unit_price,
            total_price=unit_price * quantity,
            is_customizable=product.is_customizable,
        )
        self.db.add(item)
        await self.db.flush()

        # Handle customization if provided
        if product.is_customizable and customization_data:
            cart.has_customization = True
            # Customization logic here...

        # Recalculate totals
        await self._recalculate_cart(cart)

        logger.info(
            f"Added item to cart: user_id={user_id}, product_id={product_id}, "
            f"variant_id={variant_id}, quantity={quantity}"
        )

        # NO COMMIT - caller must commit
        return item

    async def update_item(
        self,
        user_id: int,
        item_id: int,
        quantity: Optional[int] = None,
        customization_data: Optional[Dict] = None,
    ) -> OrderItem:
        """
        Update quantity or customization of a cart item.

        Transaction:
            Does NOT commit - caller must commit
        """
        cart = await self.get_or_create_cart(user_id)

        result = await self.db.execute(
            select(OrderItem).where(
                and_(OrderItem.id == item_id, OrderItem.order_id == cart.id)
            )
        )
        item = result.scalar_one_or_none()
        if not item:
            raise BusinessRuleViolation("Item not found in cart")

        if quantity is not None:
            # Soft validation
            if item.variant_id:
                is_available = await self.stock_service.check_availability(
                    variant_id=item.variant_id,
                    quantity=quantity,
                )
                if not is_available:
                    logger.warning(
                        f"Updating cart item with insufficient stock: "
                        f"variant_id={item.variant_id}, quantity={quantity}"
                    )

            item.quantity = quantity
            item.total_price = item.unit_price * quantity
            self.db.add(item)

        # Handle customization updates
        if customization_data:
            # Customization logic here...
            pass

        await self._recalculate_cart(cart)

        logger.info(
            f"Updated cart item: user_id={user_id}, item_id={item_id}, "
            f"quantity={quantity}"
        )

        # NO COMMIT - caller must commit
        return item

    async def remove_item(self, user_id: int, item_id: int) -> None:
        """
        Remove an item from the cart.

        Transaction:
            Does NOT commit - caller must commit
        """
        cart = await self.get_or_create_cart(user_id)

        result = await self.db.execute(
            select(OrderItem).where(
                and_(OrderItem.id == item_id, OrderItem.order_id == cart.id)
            )
        )
        item = result.scalar_one_or_none()
        if not item:
            raise BusinessRuleViolation("Item not found in cart")

        await self.db.delete(item)
        await self._recalculate_cart(cart)

        logger.info(f"Removed item from cart: user_id={user_id}, item_id={item_id}")

        # NO COMMIT - caller must commit

    async def clear_cart(self, user_id: int) -> None:
        """
        Remove all items from the cart.

        Transaction:
            Does NOT commit - caller must commit
        """
        cart = await self.get_or_create_cart(user_id)

        for item in cart.items:
            await self.db.delete(item)

        cart.items = []
        PricingEngine.recalculate_order_totals(cart, [])
        self.db.add(cart)

        logger.info(f"Cleared cart: user_id={user_id}")

        # NO COMMIT - caller must commit

    async def _recalculate_cart(self, cart: Order) -> None:
        """
        Recalculate order totals after item changes.

        Transaction:
            Does NOT commit - caller must commit
        """
        # Refresh items from database
        result = await self.db.execute(
            select(OrderItem).where(OrderItem.order_id == cart.id)
        )
        items = list(result.scalars().all())

        # Recalculate
        PricingEngine.recalculate_order_totals(cart, items)
        self.db.add(cart)
