"""
Checkout Service Layer

Handles the transition from transient Cart to permanent Order (PENDING_PAYMENT).
Performs final revalidation of prices, stock, and customizations.
Integrates with Razorpay for payment session creation.
"""

from decimal import Decimal
from typing import Dict, Optional, List
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from sqlalchemy.orm import selectinload

from app.orders.models import Order, OrderItem, Cart, CartItem
from app.orders.enums import OrderStatus, PaymentMethod, PaymentStatus
from app.users.enums import UserType
from app.orders.pricing import PricingEngine
from app.orders.availability import ensure_purchasable
from app.orders.state_machine import OrderStateMachine
from app.orders.payment_service import payment_gateway_service
from app.core.exceptions import (
    BusinessRuleViolation,
    InsufficientStockError,
)
from app.core.config import settings
from app.products.stock_service import StockService
import logging

logger = logging.getLogger(__name__)


class CheckoutService:
    """
    Service for transitioning a transient Cart to a PENDING_PAYMENT order.

    Principles:
    1. Revalidate everything (Price, Stock, Customizations).
    2. Convert Cart to Order only at the point of checkout.
    3. Prevents ID pollution in the orders table.
    """

    def __init__(self, db: AsyncSession):
        self.db = db
        self.state_machine = OrderStateMachine(db)
        self.stock_service = StockService(db)

    async def initiate_checkout(
        self, 
        user_id: int, 
        shipping_details: Dict, 
        payment_method: Optional[PaymentMethod] = None
    ) -> Dict:
        """
        Convert valid Cart to a PENDING_PAYMENT Order and create Razorpay order.
        """
        from app.orders.cart_service import CartService
        from app.orders.order_service import OrderService
        from app.users.models import User

        cart_service = CartService(self.db)
        order_service = OrderService(self.db)
        
        # 1. Fetch Cart
        cart = await cart_service.get_or_create_cart(user_id)
        if not cart.items:
            raise BusinessRuleViolation("Cannot checkout an empty cart")

        # 2. Identify User
        res = await self.db.execute(
            select(User)
            .where(User.id == user_id)
            .options(selectinload(User.employee_profile))
        )
        user = res.scalar_one_or_none()
        if not user:
            raise BusinessRuleViolation("User not found")

        # 3. Create NEW Order (This is where the sequential ID is finally generated)
        order_number = await order_service._generate_order_number()
        
        # Determine payment method (Use provided OR determine by role)
        if not payment_method:
            payment_method = PaymentMethod.RAZORPAY
            if user.user_type == UserType.VENDOR_EMPLOYEE:
                payment_method = PaymentMethod.WALLET
            else:
                payment_method = PaymentMethod.RAZORPAY

        # Strict Validation: Only Vendor Employees can use WALLET
        if payment_method == PaymentMethod.WALLET and user.user_type != UserType.VENDOR_EMPLOYEE:
            raise BusinessRuleViolation("Biggy Points (Wallet) are only available for Vendor Employees")

        order = Order(
            order_number=order_number,
            user_id=user_id,
            # Employees order on behalf of their company (vendor_id lives on the
            # employee profile, not the user); customer orders have no vendor.
            vendor_id=(
                user.employee_profile.vendor_id
                if user.user_type == UserType.VENDOR_EMPLOYEE and user.employee_profile
                else None
            ),
            status=OrderStatus.PENDING_PAYMENT,
            payment_method=payment_method,
            payment_status=PaymentStatus.PENDING,
            shipping_address_line1=shipping_details["line1"],
            shipping_address_line2=shipping_details.get("line2"),
            shipping_city=shipping_details["city"],
            shipping_state=shipping_details["state"],
            shipping_pincode=shipping_details["pincode"],
            shipping_phone=shipping_details["phone"],
            currency="INR",
            subtotal_amount=Decimal("0.00"),  # Calculated below
            tax_amount=Decimal("0.00"),
            shipping_amount=Decimal("0.00"),
            total_amount=Decimal("0.00"),
            items=[],  # Pre-initialize to avoid lazy loading
        )
        self.db.add(order)
        await self.db.flush()

        # 4. Convert CartItems to OrderItems with Snapshots
        items = await self._convert_items(cart, order)

        # 5. Final Revalidation of Pricing & Stock
        await self._revalidate_all_items(order, items)

        # 6. Reserve Stock
        try:
            await self._reserve_all_stock(order, items)
        except InsufficientStockError as e:
            raise BusinessRuleViolation(f"Insufficient stock: {str(e)}")

        # 7. Cleanup Cart (Clear items, the checkout is now live in Order table)
        await cart_service.clear_cart(user_id)

        # 8. Payment Gateway Integration
        if order.payment_method == PaymentMethod.RAZORPAY:
            razorpay_data = await self._create_razorpay_order(order)
            return {
                "order_id": order.id,
                "order_number": order.order_number,
                "payment_method": "RAZORPAY",
                "amount": float(order.total_amount),
                "status": "created",
                "razorpay_order_id": razorpay_data["id"],
                "razorpay_key": settings.KEY_ID,
            }

        return {
            "order_id": order.id,
            "order_number": order.order_number,
            "payment_method": order.payment_method.value,
            "amount": float(order.total_amount),
            "status": "ready_to_confirm",
        }

    async def _convert_items(self, cart: Cart, order: Order) -> List[OrderItem]:
        """
        Deep copy items from cart to order.
        Returns the list of created OrderItem objects.
        """
        from app.products.models import Product, ProductVariant
        
        items = []
        for cart_item in cart.items:
            prod_res = await self.db.execute(select(Product).where(Product.id == cart_item.product_id))
            product = ensure_purchasable(prod_res.scalar_one_or_none(), f"#{cart_item.product_id}")
            
            variant = None
            if cart_item.variant_id:
                var_res = await self.db.execute(select(ProductVariant).where(ProductVariant.id == cart_item.variant_id))
                variant = var_res.scalar_one_or_none()
            
            unit_price = PricingEngine.calculate_item_unit_price(product, variant)
            
            order_item = OrderItem(
                product_id=cart_item.product_id,
                variant_id=cart_item.variant_id,
                product_name=product.name,
                product_sku=variant.sku if variant else product.sku,
                product_thumbnail_url=product.thumbnail_url, # Basic fallback
                variant_attributes=variant.attributes if variant else None,
                quantity=cart_item.quantity,
                unit_price=unit_price,
                total_price=unit_price * cart_item.quantity,
                tax_rate=product.tax_rate,
                is_customizable=product.is_customizable,
            )
            self.db.add(order_item)
            order.items.append(order_item)
            items.append(order_item)
        
        return items

    async def retry_checkout(self, order_id: int, user_id: int) -> Dict:
        """
        Re-initiate checkout for an existing order in failed state.
        Uses the existing Order ID (sequential).
        """
        result = await self.db.execute(
            select(Order)
            .where(and_(Order.id == order_id, Order.user_id == user_id))
            .options(selectinload(Order.items))
        )
        order = result.scalar_one_or_none()

        if not order:
            raise BusinessRuleViolation("Order not found")

        if order.status not in [OrderStatus.PAYMENT_FAILED, OrderStatus.PENDING_PAYMENT]:
            raise BusinessRuleViolation(
                "Only PENDING_PAYMENT or PAYMENT_FAILED orders can be retried "
                f"(current status: {order.status.value})"
            )

        await self._revalidate_all_items(order, order.items)

        # PAYMENT_FAILED -> PAYMENT_CONFIRMED is not an allowed transition, so a
        # retried order must be back in PENDING_PAYMENT before the new payment
        # lands; otherwise the success webhook is rejected and the paid order sticks.
        await self.state_machine.transition(
            order_id=order.id,
            to_status=OrderStatus.PENDING_PAYMENT,
            changed_by_user_id=user_id,
            reason="Retrying payment session",
        )
        razorpay_data = await self._create_razorpay_order(order)

        return {
            "order_id": order.id,
            "order_number": order.order_number,
            "payment_method": "RAZORPAY",
            "amount": float(order.total_amount),
            "status": "created",
            "razorpay_order_id": razorpay_data["id"],
            "razorpay_key": settings.KEY_ID,
        }

    async def _revalidate_all_items(self, order: Order, items: List[OrderItem]) -> None:
        """
        Atomic price refresh for an Order.
        """
        from app.products.models import Product, ProductVariant

        for item in items:
            prod_res = await self.db.execute(select(Product).where(Product.id == item.product_id))
            product = ensure_purchasable(prod_res.scalar_one_or_none(), item.product_name)

            variant = None
            if item.variant_id:
                var_res = await self.db.execute(select(ProductVariant).where(ProductVariant.id == item.variant_id))
                variant = var_res.scalar_one_or_none()

            new_unit_price = PricingEngine.calculate_item_unit_price(product, variant)
            item.unit_price = new_unit_price
            item.total_price = new_unit_price * item.quantity
            item.tax_rate = product.tax_rate

        PricingEngine.recalculate_order_totals(order, items)

    async def _create_razorpay_order(self, order: Order) -> Dict:
        metadata = {
            "internal_order_id": str(order.id),
            "user_id": str(order.user_id),
            "order_number": order.order_number,
        }
        razorpay_order = await payment_gateway_service.create_order(
            amount=order.total_amount, receipt=order.order_number, metadata=metadata
        )
        order.razorpay_order_id = razorpay_order["id"]
        return razorpay_order

    async def _reserve_all_stock(self, order: Order, items: List[OrderItem]) -> None:
        for item in items:
            if not item.variant_id:
                continue
            await self.stock_service.reserve_stock(
                variant_id=item.variant_id,
                quantity=item.quantity,
                order_id=order.id,
                user_id=order.user_id,
                timeout_minutes=30,
            )

