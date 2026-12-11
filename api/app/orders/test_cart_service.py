"""CartService against the real database (rolled back per test; see conftest.py)."""

from decimal import Decimal

import pytest

from app.core.exceptions import BusinessRuleViolation
from app.orders.cart_service import CartService
from app.orders.models import Cart
from app.products.enums import ProductStatus


async def test_get_or_create_cart_is_idempotent(db_session, test_user):
    service = CartService(db_session)

    cart = await service.get_or_create_cart(test_user.id)
    again = await service.get_or_create_cart(test_user.id)

    assert isinstance(cart, Cart)
    assert cart.id is not None and again.id == cart.id
    assert cart.user_id == test_user.id
    assert cart.total_amount == Decimal("0.00")


async def test_add_item_recalculates_totals(db_session, test_user, test_product):
    service = CartService(db_session)

    item = await service.add_item(test_user.id, test_product.id, quantity=2)
    cart = await service.get_or_create_cart(test_user.id)

    assert item.quantity == 2
    assert cart.subtotal_amount == Decimal("200.00")
    assert cart.tax_amount == Decimal("36.00")  # 18% of 200
    assert cart.total_amount == (
        cart.subtotal_amount + cart.tax_amount + cart.shipping_amount
    )


async def test_add_same_product_increments_quantity(db_session, test_user, test_product):
    service = CartService(db_session)

    first = await service.add_item(test_user.id, test_product.id, quantity=1)
    second = await service.add_item(test_user.id, test_product.id, quantity=3)
    cart = await service.get_or_create_cart(test_user.id)

    assert first is second
    assert len(cart.items) == 1
    assert cart.items[0].quantity == 4
    assert cart.subtotal_amount == Decimal("400.00")


@pytest.mark.parametrize("status", [ProductStatus.DRAFT, ProductStatus.ARCHIVED])
async def test_add_unpublished_product_is_rejected(db_session, test_user, test_product, status):
    test_product.status = status
    await db_session.flush()

    with pytest.raises(BusinessRuleViolation, match="no longer available"):
        await CartService(db_session).add_item(test_user.id, test_product.id)


async def test_add_missing_product_is_rejected(db_session, test_user):
    with pytest.raises(BusinessRuleViolation, match="no longer available"):
        await CartService(db_session).add_item(test_user.id, 2_000_000_000)


async def test_update_item_quantity(db_session, test_user, test_product):
    service = CartService(db_session)
    item = await service.add_item(test_user.id, test_product.id, quantity=1)

    await service.update_item(test_user.id, item.id, quantity=5)
    cart = await service.get_or_create_cart(test_user.id)

    assert cart.items[0].quantity == 5
    assert cart.subtotal_amount == Decimal("500.00")


async def test_remove_item_empties_cart_and_totals(db_session, test_user, test_product):
    service = CartService(db_session)
    item = await service.add_item(test_user.id, test_product.id, quantity=2)

    await service.remove_item(test_user.id, item.id)
    cart = await service.get_or_create_cart(test_user.id)

    assert cart.items == []
    assert cart.subtotal_amount == Decimal("0.00")
    assert cart.total_amount == Decimal("0.00")


async def test_update_to_zero_removes_item(db_session, test_user, test_product):
    service = CartService(db_session)
    item = await service.add_item(test_user.id, test_product.id, quantity=2)

    await service.update_item(test_user.id, item.id, quantity=0)
    cart = await service.get_or_create_cart(test_user.id)

    assert cart.items == []
    assert cart.total_amount == Decimal("0.00")


async def test_cannot_touch_another_users_cart_item(db_session, test_user, test_product, admin_user):
    service = CartService(db_session)
    item = await service.add_item(test_user.id, test_product.id)

    with pytest.raises(BusinessRuleViolation):
        await service.update_item(admin_user.id, item.id, quantity=9)
    await service.remove_item(admin_user.id, item.id)  # silently ignored

    cart = await service.get_or_create_cart(test_user.id)
    assert cart.items[0].quantity == 1


async def test_clear_cart(db_session, test_user, test_product):
    service = CartService(db_session)
    await service.add_item(test_user.id, test_product.id, quantity=3)

    await service.clear_cart(test_user.id)
    await db_session.flush()
    cart = await service.get_or_create_cart(test_user.id)

    assert cart.items == []
    assert cart.total_amount == Decimal("0.00")
