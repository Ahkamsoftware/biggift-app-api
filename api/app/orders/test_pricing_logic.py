import pytest
from decimal import Decimal
from unittest.mock import MagicMock
from app.orders.pricing import PricingEngine
from app.orders.models import Order, OrderItem
from app.products.models import Product, ProductVariant


def test_calculate_item_unit_price_no_variant():
    """Test unit price calculation when no variant is present."""
    product = MagicMock(spec=Product)
    product.base_price = Decimal("100.00")

    price = PricingEngine.calculate_item_unit_price(product)
    assert price == Decimal("100.00")


def test_calculate_item_unit_price_with_variant():
    """Test unit price calculation with a variant price offset."""
    product = MagicMock(spec=Product)
    product.base_price = Decimal("100.00")

    variant = MagicMock(spec=ProductVariant)
    variant.price_offset = Decimal("25.50")

    price = PricingEngine.calculate_item_unit_price(product, variant)
    assert price == Decimal("125.50")


def test_calculate_tax():
    """Test GST calculation logic."""
    amount = Decimal("1000.00")
    tax = PricingEngine.calculate_tax(amount, Decimal("18.0"))
    assert tax == Decimal("180.00")

    # Test rounding
    amount_odd = Decimal("33.33")
    tax_odd = PricingEngine.calculate_tax(amount_odd, Decimal("18.0"))
    # 33.33 * 0.18 = 5.9994 -> 6.00
    assert tax_odd == Decimal("6.00")


def test_recalculate_order_totals():
    """Test the aggregation of item prices into order totals."""
    order = Order()

    item1 = MagicMock(spec=OrderItem)
    item1.total_price = Decimal("500.00")

    item2 = MagicMock(spec=OrderItem)
    item2.total_price = Decimal("250.00")

    PricingEngine.recalculate_order_totals(
        order, [item1, item2]
    )

    assert order.subtotal_amount == Decimal("750.00")
    assert order.tax_amount == Decimal("135.00")  # 750 * 0.18
    assert order.total_amount == Decimal("885.00")
    assert order.shipping_amount == Decimal("0")
    assert order.discount_amount == Decimal("0")
