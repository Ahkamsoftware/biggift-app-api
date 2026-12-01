import pytest
from unittest.mock import AsyncMock, patch, MagicMock
from decimal import Decimal
from app.orders.checkout_service import CheckoutService
from app.orders.models import Order, OrderItem
from app.orders.enums import OrderStatus, PaymentMethod
from app.products.models import Product


@pytest.mark.async_with_db
async def test_initiate_checkout_success():
    """Test successful checkout initiation with price revalidation."""
    db = AsyncMock()

    # Setup cart and items
    cart = Order(
        id=1, user_id=1, status=OrderStatus.DRAFT, payment_method=PaymentMethod.RAZORPAY
    )
    item = OrderItem(
        order_id=1,
        product_id=10,
        product_name="Old Name",
        unit_price=Decimal("10.00"),
        quantity=2,
    )
    cart.items = [item]

    # Mock cart retrieve (from CartService)
    with patch(
        "app.orders.cart_service.CartService.get_or_create_cart", return_value=cart
    ):
        # Mock product retrieve for revalidation
        product = Product(
            id=10, name="Fresh Name", base_price=Decimal("15.00"), sku="SKU-123"
        )
        mock_prod_res = MagicMock()
        mock_prod_res.scalar_one_or_none.return_value = product
        db.execute.return_value = mock_prod_res

        service = CheckoutService(db)

        # Mock StateMachine transition
        with patch.object(
            service.state_machine, "transition", AsyncMock()
        ) as mock_transition:
            shipping_details = {
                "line1": "123 Street",
                "city": "Mumbai",
                "state": "MH",
                "pincode": "400001",
                "phone": "9876543210",
            }

            response = await service.initiate_checkout(
                user_id=1, shipping_details=shipping_details
            )

            # Verify revalidation happened
            assert item.unit_price == Decimal("15.00")  # Updated from 10.00 to 15.00
            assert item.product_name == "Fresh Name"
            assert cart.shipping_city == "Mumbai"

            # Verify state transition
            mock_transition.assert_called_once()
            assert response["razorpay_order_id"].startswith("rzp_order_")


@pytest.mark.async_with_db
async def test_initiate_checkout_empty_cart():
    """Verify that empty carts cannot be checked out."""
    db = AsyncMock()
    cart = Order(id=1, user_id=1, status=OrderStatus.DRAFT)
    cart.items = []

    with patch(
        "app.orders.cart_service.CartService.get_or_create_cart", return_value=cart
    ):
        service = CheckoutService(db)
        with pytest.raises(Exception) as excinfo:
            await service.initiate_checkout(user_id=1, shipping_details={})

        assert "empty cart" in str(excinfo.value).lower()


@pytest.mark.async_with_db
async def test_initiate_checkout_inactive_product():
    """Test rejection of checkout if a product is no longer active."""
    db = AsyncMock()
    cart = Order(id=1, user_id=1, status=OrderStatus.DRAFT)
    item = OrderItem(order_id=1, product_id=10)
    cart.items = [item]

    with patch(
        "app.orders.cart_service.CartService.get_or_create_cart", return_value=cart
    ):
        # Mock inactive product
        product = Product(id=10, status="INACTIVE")
        mock_res = MagicMock()
        mock_res.scalar_one_or_none.return_value = product
        db.execute.return_value = mock_res

        service = CheckoutService(db)
        with pytest.raises(Exception) as excinfo:
            await service.initiate_checkout(
                user_id=1,
                shipping_details={
                    "line1": "test",
                    "city": "test",
                    "state": "test",
                    "pincode": "test",
                    "phone": "test",
                },
            )

        assert "no longer available" in str(excinfo.value).lower()
