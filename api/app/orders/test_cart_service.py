from unittest.mock import MagicMock
import pytest
from unittest.mock import AsyncMock, patch
from decimal import Decimal
from app.orders.cart_service import CartService
from app.orders.models import Order, OrderItem
from app.orders.enums import OrderStatus
from app.products.models import Product


@pytest.mark.async_with_db
async def test_get_or_create_cart_new():
    """Test that a new cart is created if one doesn't exist."""
    db = AsyncMock()
    # Mock result of cart search (None)
    mock_result = MagicMock()
    mock_result.scalar_one_or_none.return_value = None
    db.execute.return_value = mock_result

    service = CartService(db)

    # Mock _generate_order_number from OrderService
    with patch(
        "app.orders.order_service.OrderService._generate_order_number",
        return_value="ORD-2026-00001",
    ):
        cart = await service.get_or_create_cart(user_id=1)

        assert cart.status == OrderStatus.DRAFT
        assert cart.order_number == "ORD-2026-00001"
        assert cart.user_id == 1
        db.add.assert_called()


@pytest.mark.async_with_db
async def test_get_or_create_cart_existing():
    """Test that an existing DRAFT cart is retrieved."""
    db = AsyncMock()
    existing_cart = Order(id=1, user_id=1, status=OrderStatus.DRAFT)

    mock_result = MagicMock()
    mock_result.scalar_one_or_none.return_value = existing_cart
    db.execute.return_value = mock_result

    service = CartService(db)
    cart = await service.get_or_create_cart(user_id=1)

    assert cart.id == 1
    db.add.assert_not_called()


@pytest.mark.async_with_db
async def test_add_item_to_cart():
    """Test adding an item and recalculating totals."""
    db = AsyncMock()
    cart = Order(id=10, user_id=1, status=OrderStatus.DRAFT)

    # Mock cart retrieve
    mock_cart_res = MagicMock()
    mock_cart_res.scalar_one_or_none.return_value = cart

    # Mock product retrieve
    product = Product(
        id=5, name="Gift Box", base_price=Decimal("50.00"), is_customizable=False
    )
    mock_product_res = MagicMock()
    mock_product_res.scalar_one_or_none.return_value = product

    # Mock order items for recalculation
    mock_items_res = MagicMock()
    mock_items_res.scalars.return_value.all.return_value = []  # Initially empty

    db.execute.side_effect = [mock_cart_res, mock_product_res, mock_items_res]

    service = CartService(db)

    # Add item
    with patch.object(service, "_recalculate_cart", AsyncMock()):
        item = await service.add_item(user_id=1, product_id=5, quantity=2)

        assert item.product_id == 5
        assert item.quantity == 2
        assert item.unit_price == Decimal("50.00")
        assert item.total_price == Decimal("100.00")
        db.add.assert_called()  # Added item


@pytest.mark.async_with_db
async def test_remove_item_from_cart():
    """Test removing an item and triggering recalculation."""
    db = AsyncMock()
    cart = Order(id=10, user_id=1, status=OrderStatus.DRAFT)
    item = OrderItem(id=1, order_id=10, product_id=5)

    # Mock cart retrieve
    mock_cart_res = MagicMock()
    mock_cart_res.scalar_one_or_none.return_value = cart

    # Mock item retrieve
    mock_item_res = MagicMock()
    mock_item_res.scalar_one_or_none.return_value = item

    db.execute.side_effect = [mock_cart_res, mock_item_res]

    service = CartService(db)

    with patch.object(service, "_recalculate_cart", AsyncMock()):
        await service.remove_item(user_id=1, item_id=1)
        db.delete.assert_called_with(item)
