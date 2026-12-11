"""Retrying payment for an existing order (real database, Razorpay stubbed)."""

from decimal import Decimal
from unittest.mock import AsyncMock

import pytest

from conftest import SHIPPING
from app.core.exceptions import BusinessRuleViolation
from app.orders.checkout_service import CheckoutService
from app.orders.enums import OrderStatus, PaymentMethod
from app.orders.models import Order, OrderItem
from app.orders.state_machine import OrderStateMachine
from app.products.enums import ProductStatus


@pytest.fixture
def razorpay(monkeypatch):
    from app.orders import checkout_service

    stub = AsyncMock(return_value={"id": "rzp_retry_456"})
    monkeypatch.setattr(checkout_service.payment_gateway_service, "create_order", stub)
    return stub


async def _order(db_session, user, product, status) -> Order:
    order = Order(
        order_number=f"PYTEST-RETRY-{user.id}-{status.value}",
        user_id=user.id,
        status=status,
        payment_method=PaymentMethod.RAZORPAY,
        shipping_address_line1=SHIPPING["line1"],
        shipping_city=SHIPPING["city"],
        shipping_state=SHIPPING["state"],
        shipping_pincode=SHIPPING["pincode"],
        shipping_phone=SHIPPING["phone"],
        subtotal_amount=Decimal("100.00"),
        tax_amount=Decimal("18.00"),
        shipping_amount=Decimal("0.00"),
        total_amount=Decimal("118.00"),
    )
    order.items = [
        OrderItem(
            product_id=product.id,
            product_name=product.name,
            product_sku=product.sku,
            quantity=1,
            unit_price=Decimal("100.00"),
            total_price=Decimal("100.00"),
            tax_rate=Decimal("18.00"),
        )
    ]
    db_session.add(order)
    await db_session.flush()
    return order


@pytest.mark.parametrize("status", [OrderStatus.PAYMENT_FAILED, OrderStatus.PENDING_PAYMENT])
async def test_retry_checkout(db_session, test_user, test_product, razorpay, status):
    order = await _order(db_session, test_user, test_product, status)

    response = await CheckoutService(db_session).retry_checkout(order.id, test_user.id)

    assert response["order_id"] == order.id
    assert response["razorpay_order_id"] == "rzp_retry_456"
    assert order.razorpay_order_id == "rzp_retry_456"
    # Back in PENDING_PAYMENT, so the success webhook can confirm the payment.
    assert order.status == OrderStatus.PENDING_PAYMENT
    assert OrderStatus.PAYMENT_CONFIRMED in OrderStateMachine.ALLOWED_TRANSITIONS[order.status]


async def test_retry_reprices_items(db_session, test_user, test_product, razorpay):
    order = await _order(db_session, test_user, test_product, OrderStatus.PAYMENT_FAILED)
    test_product.base_price = Decimal("120.00")
    await db_session.flush()

    response = await CheckoutService(db_session).retry_checkout(order.id, test_user.id)

    assert order.items[0].unit_price == Decimal("120.00")
    assert order.subtotal_amount == Decimal("120.00")
    assert response["amount"] == float(order.total_amount)


async def test_retry_checkout_invalid_status(db_session, test_user, test_product, razorpay):
    order = await _order(db_session, test_user, test_product, OrderStatus.PROCESSING)

    with pytest.raises(BusinessRuleViolation) as excinfo:
        await CheckoutService(db_session).retry_checkout(order.id, test_user.id)
    assert "Only PENDING_PAYMENT or PAYMENT_FAILED orders can be retried" in str(excinfo.value)
    razorpay.assert_not_awaited()


async def test_retry_checkout_unavailable_product(db_session, test_user, test_product, razorpay):
    order = await _order(db_session, test_user, test_product, OrderStatus.PAYMENT_FAILED)
    test_product.status = ProductStatus.ARCHIVED
    await db_session.flush()

    with pytest.raises(BusinessRuleViolation, match="no longer available"):
        await CheckoutService(db_session).retry_checkout(order.id, test_user.id)
    razorpay.assert_not_awaited()


async def test_retry_someone_elses_order(db_session, test_user, admin_user, test_product, razorpay):
    order = await _order(db_session, test_user, test_product, OrderStatus.PAYMENT_FAILED)

    with pytest.raises(BusinessRuleViolation, match="not found"):
        await CheckoutService(db_session).retry_checkout(order.id, admin_user.id)
