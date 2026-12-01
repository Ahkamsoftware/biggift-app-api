"""
Pricing Engine for BigWish Orders

Pure functional logic for calculating order and item prices.
Ensures consistency and prevents tampering.
"""

from decimal import Decimal
from typing import List, Optional, Dict, Any
from app.products.models import Product, ProductVariant
from app.customizations.models import Customization
from app.orders.models import Order, OrderItem
from app.orders.shipping_service import ShippingService


class PricingEngine:
    @staticmethod
    def calculate_item_unit_price(
        product: Product, variant: Optional[ProductVariant] = None
    ) -> Decimal:
        """Calculate base unit price for a product and its variant."""
        # 1. Priority: Offer Price (Flash Sales)
        if product.offer_price is not None and product.offer_price > 0:
            return product.offer_price

        # 2. Standard Pricing
        price = product.base_price
        if variant:
            price += variant.price_offset
        return price

    @staticmethod
    async def calculate_customization_surcharge(
        customizations: List[Customization],
    ) -> Decimal:
        """
        Calculate total surcharge for all customizations on an item.
        Note: Pricing logic for customizations is server-calculated and stored in
        Customization.calculated_price during submission/update.
        """
        return sum((c.calculated_price for c in customizations), Decimal("0"))

    @staticmethod
    def calculate_tax(amount: Decimal, tax_rate: Decimal = Decimal("18.0")) -> Decimal:
        """Calculate tax (GST) for a given amount."""
        return (amount * (tax_rate / Decimal("100"))).quantize(Decimal("0.01"))

    @classmethod
    def recalculate_order_totals(cls, order: Any, items: List[OrderItem]) -> None:
        """
        Aggregate all items and customizations to calculate order-level financial details.
        Updates the order object in-place.
        """
        subtotal = Decimal("0.00")
        total_tax = Decimal("0.00")

        # Configurable: Pull from settings if needed
        # shipping_base = Decimal(str(settings.SHIPPING_BASE_COST))

        for item in items:
            # Ensure item.total_price is up to date
            item.total_price = (item.unit_price * Decimal(str(item.quantity))).quantize(Decimal("0.01"))
            
            subtotal += item.total_price

            # Dynamic Tax Calculation (Use denormalized tax_rate on OrderItem or fallback to 18%)
            item_tax_rate = getattr(item, "tax_rate", Decimal("18.0"))
            total_tax += cls.calculate_tax(item.total_price, item_tax_rate)

        order.subtotal_amount = subtotal.quantize(Decimal("0.01"))
        order.tax_amount = total_tax.quantize(Decimal("0.01"))
        order.discount_amount = Decimal("0.00").quantize(Decimal("0.01"))
        
        # Calculate shipping based on the items provided
        order.shipping_amount = ShippingService.calculate_shipping(order, items)

        # Final Total = Subtotal + Tax + Shipping - Discount
        order.total_amount = (
            order.subtotal_amount
            + order.tax_amount
            + order.shipping_amount
            - order.discount_amount
        ).quantize(Decimal("0.01"))
