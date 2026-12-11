from __future__ import annotations
"""
Cart Service Layer

Business logic for managing the persistent transient Cart.
Handles item management, price recalculation, and conversion to Order.
This architecture prevents ID sequence gaps in the 'orders' table.
"""

import logging
from decimal import Decimal
from typing import List, Optional, Dict, TYPE_CHECKING, Any, cast
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, delete
from sqlalchemy.orm import selectinload
from sqlalchemy.orm.attributes import set_committed_value
from sqlalchemy.exc import IntegrityError

if TYPE_CHECKING:
    from app.orders.schemas import CartResponse

from app.orders.models import Order, OrderItem, Cart, CartItem
from app.orders.pricing import PricingEngine
from app.orders.availability import ensure_purchasable
from app.products.models import Product, ProductVariant
from app.core.exceptions import BusinessRuleViolation
from app.utils.currency import format_currency

logger = logging.getLogger(__name__)


class CartService:
    """
    Service for managing the user's persistent transient Cart.
    """

    def __init__(self, db: AsyncSession):
        self.db = db

    def _get_best_thumbnail(self, product: Product) -> Optional[str]:
        if product.thumbnail_url:
            return product.thumbnail_url
        try:
            if product.images:
                sorted_images = sorted(product.images, key=lambda x: getattr(x, 'display_order', 0))
                return sorted_images[0].image_url
        except Exception:
            pass
        return None

    async def get_or_create_cart(self, user_id: int) -> Cart:
        """Retrieve existing Cart or create a new one."""
        result = await self.db.execute(
            select(Cart)
            .where(Cart.user_id == user_id)
            .options(selectinload(Cart.items))
        )
        cart = result.scalar_one_or_none()

        if not cart:
            try:
                async with self.db.begin_nested():
                    cart = Cart(
                        user_id=user_id,
                        subtotal_amount=Decimal("0.00"),
                        tax_amount=Decimal("0.00"),
                        shipping_amount=Decimal("0.00"),
                        total_amount=Decimal("0.00"),
                    )
                    cart.items = [] # Explicitly initialize to prevent lazy loading
                    self.db.add(cart)
                    await self.db.flush()
            except IntegrityError:
                result = await self.db.execute(
                    select(Cart).where(Cart.user_id == user_id).options(selectinload(Cart.items))
                )
                cart = result.scalar_one_or_none()
                if not cart:
                    raise
        return cart

    async def add_item(
        self,
        user_id: int,
        product_id: int,
        quantity: int = 1,
        variant_id: Optional[int] = None,
        customization_data: Optional[Dict] = None,
    ) -> CartItem:
        """Add item to cart or increment quantity."""
        # Reject missing / unpublished products up front: a bad product_id would
        # otherwise break every later cart recalculation.
        prod_res = await self.db.execute(select(Product).where(Product.id == product_id))
        ensure_purchasable(prod_res.scalar_one_or_none(), f"#{product_id}")

        cart = await self.get_or_create_cart(user_id)

        # Check for existing item
        existing_item = None
        for item in cart.items:
            if item.product_id == product_id and item.variant_id == variant_id:
                if item.customization_data == customization_data:
                    existing_item = item
                    break

        if existing_item:
            existing_item.quantity += quantity
            item = existing_item
        else:
            item = CartItem(
                cart_id=cart.id,
                product_id=product_id,
                variant_id=variant_id,
                quantity=quantity,
                customization_data=customization_data,
            )
            self.db.add(item)
            cart.items.append(item)

        await self._recalculate_cart(cart)
        return item

    async def update_item(
        self,
        user_id: int,
        item_id: int,
        quantity: Optional[int] = None,
        customization_data: Optional[Dict] = None,
    ) -> CartItem:
        """Update cart item."""
        result = await self.db.execute(
            select(CartItem)
            .join(Cart)
            .where(and_(Cart.user_id == user_id, CartItem.id == item_id))
        )
        item = result.scalar_one_or_none()
        if not item:
            raise BusinessRuleViolation("Cart item not found")

        if quantity is not None and quantity <= 0:
            await self._delete_item(item)
            return item

        if quantity is not None:
            item.quantity = quantity
        if customization_data is not None:
            item.customization_data = customization_data

        result = await self.db.execute(
            select(Cart).where(Cart.id == item.cart_id).options(selectinload(Cart.items))
        )
        cart = result.scalar_one()
        await self._recalculate_cart(cart)
        return item

    async def remove_item(self, user_id: int, item_id: int) -> None:
        """Remove item."""
        result = await self.db.execute(
            select(CartItem).join(Cart).where(and_(Cart.user_id == user_id, CartItem.id == item_id))
        )
        item = result.scalar_one_or_none()
        if item:
            await self._delete_item(item)

    async def _delete_item(self, item: CartItem) -> None:
        """Delete a cart item and recalculate totals without it.

        The session does not autoflush, so the DELETE is flushed before the cart
        is re-read; otherwise the removed item is still loaded and still counted.
        """
        cart_id = item.cart_id
        await self.db.delete(item)
        await self.db.flush()
        result = await self.db.execute(
            select(Cart)
            .where(Cart.id == cart_id)
            .options(selectinload(Cart.items))
            .execution_options(populate_existing=True)
        )
        cart = result.scalar_one()
        await self._recalculate_cart(cart)

    async def clear_cart(self, user_id: int) -> None:
        """Clear cart."""
        cart = await self.get_or_create_cart(user_id)
        await self.db.execute(delete(CartItem).where(CartItem.cart_id == cart.id))
        # Keep the loaded cart in step with the bulk DELETE (no stale items).
        for item in list(cart.items):
            self.db.expunge(item)
        set_committed_value(cart, "items", [])
        cart.subtotal_amount = Decimal("0.00")
        cart.tax_amount = Decimal("0.00")
        cart.shipping_amount = Decimal("0.00")
        cart.total_amount = Decimal("0.00")

    async def _recalculate_cart(self, cart: Cart) -> None:
        """Recalculate totals."""
        if not cart.items:
            cart.subtotal_amount = Decimal("0.00")
            cart.tax_amount = Decimal("0.00")
            cart.shipping_amount = Decimal("0.00")
            cart.total_amount = Decimal("0.00")
            return

        subtotal = Decimal("0.00")
        total_tax = Decimal("0.00")
        
        for item in cart.items:
            prod_res = await self.db.execute(select(Product).where(Product.id == item.product_id))
            product = prod_res.scalar_one()
            
            variant = None
            if item.variant_id:
                var_res = await self.db.execute(select(ProductVariant).where(ProductVariant.id == item.variant_id))
                variant = var_res.scalar_one_or_none()

            # Set relationships to prevent lazy loading/None errors in response
            item.product = product
            item.variant = variant

            unit_price = PricingEngine.calculate_item_unit_price(product, variant)
            item_total = unit_price * item.quantity
            subtotal += item_total
            total_tax += PricingEngine.calculate_tax(item_total, product.tax_rate or Decimal("18.0"))

        cart.subtotal_amount = subtotal
        cart.tax_amount = total_tax
        
        from app.orders.shipping_service import ShippingService
        # Shim for ShippingService which expects an Order object
        class OrderShim:
            def __init__(self, subtotal): self.subtotal_amount = subtotal
            
        cart.shipping_amount = ShippingService.calculate_shipping(cast(Any, OrderShim(subtotal)), cart.items)
        cart.total_amount = (cart.subtotal_amount + cart.tax_amount + cart.shipping_amount).quantize(Decimal("0.01"))
        
        await self.db.flush()

    async def get_cart_response(self, user_id: int) -> CartResponse:
        """Get formatted response."""
        from app.orders.schemas import CartResponse, CartItemResponse

        result = await self.db.execute(
            select(Cart).where(Cart.user_id == user_id).options(
                selectinload(Cart.items).selectinload(CartItem.product),
                selectinload(Cart.items).selectinload(CartItem.variant),
            )
        )
        cart = result.scalar_one_or_none()
        if not cart:
            cart = await self.get_or_create_cart(user_id)
            # If we just created it, it might still need eager loading for product/variant
            # but usually it's empty. To be safe for subsequent logic, we re-verify.

        await self._recalculate_cart(cart)

        item_responses = []
        for item in cart.items:
            unit_price = PricingEngine.calculate_item_unit_price(item.product, item.variant)
            total_price = unit_price * item.quantity
            item_responses.append(
                CartItemResponse(
                    id=item.id,
                    product_id=item.product_id,
                    product_name=item.product.name,
                    product_sku=item.variant.sku if item.variant else item.product.sku,
                    variant_id=item.variant_id,
                    variant_attributes=item.variant.attributes if item.variant else None,
                    quantity=item.quantity,
                    unit_price=unit_price,
                    total_price=total_price,
                    is_customizable=item.product.is_customizable,
                    product_thumbnail_url=self._get_best_thumbnail(item.product),
                    formatted_unit_price=format_currency(unit_price, "INR"),
                    formatted_total_price=format_currency(total_price, "INR"),
                )
            )

        return CartResponse(
            order_id=cart.id, # Map to order_id for frontend compatibility
            order_number=f"CART-{user_id}",
            items=item_responses,
            subtotal_amount=cart.subtotal_amount,
            tax_amount=cart.tax_amount,
            shipping_amount=cart.shipping_amount,
            discount_amount=Decimal("0.00"),
            total_amount=cart.total_amount,
            has_customization=any(i.customization_data for i in cart.items),
            formatted_subtotal=format_currency(cart.subtotal_amount, "INR"),
            formatted_tax=format_currency(cart.tax_amount, "INR"),
            formatted_shipping=format_currency(cart.shipping_amount, "INR"),
            formatted_discount=format_currency(Decimal("0.00"), "INR"),
            formatted_total=format_currency(cart.total_amount, "INR"),
        )
