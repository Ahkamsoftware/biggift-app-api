from decimal import Decimal
from types import SimpleNamespace
from unittest.mock import MagicMock

import pytest

from app.orders import shipping_service
from app.orders.models import Order
from app.orders.pricing import PricingEngine
from app.products.models import Product, ProductVariant


def _product(base="100.00", offer=None):
    product = MagicMock(spec=Product)
    product.base_price = Decimal(base)
    product.offer_price = Decimal(offer) if offer is not None else None
    return product


def _item(unit_price, quantity, tax_rate="18.0"):
    # OrderItem-shaped object; total_price is (re)computed by the engine
    return SimpleNamespace(
        unit_price=Decimal(unit_price),
        quantity=quantity,
        tax_rate=Decimal(tax_rate),
        total_price=None,
    )


@pytest.fixture
def shipping_rates(monkeypatch):
    """Pin the configurable shipping rates so totals are deterministic."""
    cfg = shipping_service.settings
    monkeypatch.setattr(cfg, "SHIPPING_BASE_COST", 50, raising=False)
    monkeypatch.setattr(cfg, "SHIPPING_PER_ITEM_COST", 10, raising=False)
    monkeypatch.setattr(cfg, "SHIPPING_FREE_THRESHOLD", 1000, raising=False)


def test_calculate_item_unit_price_no_variant():
    """Unit price is the base price when there is no variant or offer."""
    assert PricingEngine.calculate_item_unit_price(_product()) == Decimal("100.00")


def test_calculate_item_unit_price_with_variant():
    """A variant adds its price offset to the base price."""
    variant = MagicMock(spec=ProductVariant)
    variant.price_offset = Decimal("25.50")

    assert PricingEngine.calculate_item_unit_price(_product(), variant) == Decimal("125.50")


def test_offer_price_takes_priority():
    """A positive offer (flash sale) price wins over base price and variant offset."""
    variant = MagicMock(spec=ProductVariant)
    variant.price_offset = Decimal("25.50")

    assert PricingEngine.calculate_item_unit_price(_product(offer="79.00"), variant) == Decimal("79.00")
    # a zero offer is ignored
    assert PricingEngine.calculate_item_unit_price(_product(offer="0")) == Decimal("100.00")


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


def test_recalculate_order_totals(shipping_rates):
    """Items -> line totals, per-item GST, shipping below the free threshold."""
    order = Order()
    items = [_item("250.00", 2), _item("125.00", 2, tax_rate="5.0")]

    PricingEngine.recalculate_order_totals(order, items)

    assert [i.total_price for i in items] == [Decimal("500.00"), Decimal("250.00")]
    assert order.subtotal_amount == Decimal("750.00")
    assert order.tax_amount == Decimal("102.50")  # 500 * 18% + 250 * 5%
    assert order.discount_amount == Decimal("0.00")
    assert order.shipping_amount == Decimal("70.00")  # 50 base + 2 items * 10
    assert order.total_amount == Decimal("922.50")


def test_recalculate_order_totals_free_shipping(shipping_rates):
    """Orders above the threshold ship free."""
    order = Order()
    items = [_item("600.00", 2)]

    PricingEngine.recalculate_order_totals(order, items)

    assert order.subtotal_amount == Decimal("1200.00")
    assert order.tax_amount == Decimal("216.00")
    assert order.shipping_amount == Decimal("0.00")
    assert order.total_amount == Decimal("1416.00")
