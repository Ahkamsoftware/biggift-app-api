"""Cart -> order checkout against the real database (Razorpay stubbed)."""

from decimal import Decimal
from unittest.mock import AsyncMock

import pytest
from sqlalchemy import select

from conftest import SHIPPING, _make_user
from app.core.exceptions import BusinessRuleViolation
from app.orders.cart_service import CartService
from app.orders.checkout_service import CheckoutService
from app.orders.enums import OrderStatus, PaymentMethod, PaymentStatus
from app.orders.models import Order
from app.products.enums import ProductStatus
from app.users.enums import UserType


@pytest.fixture
def razorpay(monkeypatch):
    from app.orders import checkout_service

    stub = AsyncMock(return_value={"id": "rzp_test_123"})
    monkeypatch.setattr(checkout_service.payment_gateway_service, "create_order", stub)
    return stub


async def _checkout(db_session, user_id, **kwargs):
    return await CheckoutService(db_session).initiate_checkout(
        user_id=user_id, shipping_details=SHIPPING, **kwargs
    )


async def test_initiate_checkout_success(db_session, test_user, test_product, razorpay):
    await CartService(db_session).add_item(test_user.id, test_product.id, quantity=2)

    result = await _checkout(db_session, test_user.id)

    assert result["payment_method"] == "RAZORPAY"
    assert result["razorpay_order_id"] == "rzp_test_123"
    order = await db_session.get(Order, result["order_id"])
    assert order.status == OrderStatus.PENDING_PAYMENT
    assert order.payment_status == PaymentStatus.PENDING
    assert order.vendor_id is None  # customer orders have no company
    assert order.razorpay_order_id == "rzp_test_123"
    assert order.subtotal_amount == Decimal("200.00")
    assert result["amount"] == float(order.total_amount)
    assert [(i.product_name, i.quantity, i.unit_price) for i in order.items] == [
        ("Pytest Gift Box", 2, Decimal("100.00"))
    ]
    razorpay.assert_awaited_once()

    # The cart is emptied once the order exists.
    cart = await CartService(db_session).get_or_create_cart(test_user.id)
    assert cart.items == []


async def test_checkout_uses_current_price(db_session, test_user, test_product, razorpay):
    await CartService(db_session).add_item(test_user.id, test_product.id, quantity=1)
    test_product.base_price = Decimal("150.00")
    await db_session.flush()

    result = await _checkout(db_session, test_user.id)

    order = await db_session.get(Order, result["order_id"])
    assert order.items[0].unit_price == Decimal("150.00")
    assert order.subtotal_amount == Decimal("150.00")


async def test_initiate_checkout_inactive_product(db_session, test_user, test_product, razorpay):
    await CartService(db_session).add_item(test_user.id, test_product.id)
    test_product.status = ProductStatus.UNPUBLISHED  # unpublished after it was added
    await db_session.flush()

    with pytest.raises(BusinessRuleViolation, match="no longer available"):
        await _checkout(db_session, test_user.id)
    razorpay.assert_not_awaited()


async def test_checkout_empty_cart(db_session, test_user, razorpay):
    with pytest.raises(BusinessRuleViolation, match="empty cart"):
        await _checkout(db_session, test_user.id)


async def test_wallet_payment_only_for_employees(db_session, test_user, test_product, razorpay):
    await CartService(db_session).add_item(test_user.id, test_product.id)

    with pytest.raises(BusinessRuleViolation, match="only available for Vendor Employees"):
        await _checkout(db_session, test_user.id, payment_method=PaymentMethod.WALLET)


async def test_employee_order_belongs_to_their_company(
    db_session, test_vendor, test_product, razorpay
):
    from app.profiles.models import EmployeeProfile

    employee = await _make_user(db_session, UserType.VENDOR_EMPLOYEE)
    db_session.add(
        EmployeeProfile(user_id=employee.id, vendor_id=test_vendor.id, full_name="Pytest Employee")
    )
    await db_session.flush()
    employee_id = employee.id
    db_session.expunge(employee)  # make checkout load the user (and profile) itself
    await CartService(db_session).add_item(employee_id, test_product.id)

    result = await _checkout(db_session, employee_id)

    assert result["payment_method"] == "WALLET"
    assert result["status"] == "ready_to_confirm"
    order = (await db_session.execute(select(Order).where(Order.id == result["order_id"]))).scalar_one()
    assert order.vendor_id == test_vendor.id
    razorpay.assert_not_awaited()
