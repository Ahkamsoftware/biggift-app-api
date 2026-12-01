import pytest
from unittest.mock import AsyncMock, patch, MagicMock
from decimal import Decimal
from app.orders.checkout_service import CheckoutService
from app.orders.models import Order, OrderItem
from app.orders.enums import OrderStatus, PaymentMethod
from app.products.models import Product
from app.core.exceptions import BusinessRuleViolation

@pytest.mark.asyncio
async def test_retry_checkout_pending_payment():
    """Test that retry_checkout works for PENDING_PAYMENT status."""
    db = AsyncMock()
    
    # 1. Setup order in PENDING_PAYMENT
    order = Order(
        id=20, 
        user_id=15, 
        status=OrderStatus.PENDING_PAYMENT, 
        order_number="ORD-123",
        total_amount=Decimal("100.00")
    )
    item = OrderItem(
        order_id=20,
        product_id=10,
        product_name="Test Product",
        unit_price=Decimal("100.00"),
        quantity=1
    )
    order.items = [item]

    # Mock order retrieval
    mock_order_res = MagicMock()
    mock_order_res.scalar_one_or_none.return_value = order
    db.execute.return_value = mock_order_res

    # Mock product retrieval for revalidation
    product = Product(
        id=10, name="Test Product", base_price=Decimal("100.00"), sku="SKU-123", status="ACTIVE"
    )
    
    # We need to simulate multiple db.execute calls
    # 1st: select Order
    # 2nd+: select Product in _revalidate_all_items
    side_effects = [mock_order_res]
    
    # Mock product result
    mock_prod_res = MagicMock()
    mock_prod_res.scalar_one_or_none.return_value = product
    side_effects.append(mock_prod_res)
    
    db.execute.side_effect = side_effects

    service = CheckoutService(db)

    # 2. Mock state machine and payment gateway
    with patch.object(service.state_machine, "transition", AsyncMock()) as mock_transition, \
         patch("app.orders.checkout_service.payment_gateway_service.create_order", AsyncMock(return_value={"id": "rzp_test_123"})):
        
        # 3. Call retry_checkout
        response = await service.retry_checkout(order_id=20, user_id=15)

        # 4. Assertions
        assert response["razorpay_order_id"] == "rzp_test_123"
        assert response["order_id"] == 20
        
        # Verify transition was called even if it was already PENDING_PAYMENT
        mock_transition.assert_called_once_with(
            order_id=20,
            to_status=OrderStatus.PENDING_PAYMENT,
            changed_by_user_id=15,
            reason="Retrying payment session"
        )

@pytest.mark.asyncio
async def test_retry_checkout_invalid_status():
    """Test that retry_checkout still fails for other statuses like PROCESSING."""
    db = AsyncMock()
    
    order = Order(id=20, user_id=15, status=OrderStatus.PROCESSING)
    mock_order_res = MagicMock()
    mock_order_res.scalar_one_or_none.return_value = order
    db.execute.return_value = mock_order_res

    service = CheckoutService(db)

    with pytest.raises(BusinessRuleViolation) as excinfo:
        await service.retry_checkout(order_id=20, user_id=15)
    
    assert "Only PENDING_PAYMENT or PAYMENT_FAILED orders can be retried" in str(excinfo.value)
