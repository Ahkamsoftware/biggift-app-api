import pytest
from unittest.mock import AsyncMock, patch, MagicMock
from decimal import Decimal
from datetime import datetime
from app.orders.order_service import OrderService
from app.orders.models import Order, OrderReturnRequest
from app.orders.enums import OrderStatus, RefundReason


@pytest.mark.async_with_db
async def test_request_return_success():
    """Test successful return request creation."""
    db = AsyncMock()
    order = Order(
        id=1,
        user_id=1,
        status=OrderStatus.DELIVERED,
        actual_delivery_date=datetime.utcnow(),
    )

    # Mock order retrieval
    mock_res = MagicMock()
    mock_res.scalar_one_or_none.return_value = order
    db.execute.return_value = mock_res

    service = OrderService(db)

    # Mock StateMachine
    with patch.object(
        service.state_machine, "transition", AsyncMock()
    ) as mock_transition:
        return_req = await service.request_return(
            order_id=1,
            user_id=1,
            reason=RefundReason.PRODUCT_DEFECTIVE,
            description="Broken item",
            proof_media_urls=["http://img.com/broken.jpg"],
        )

        assert return_req.order_id == 1
        assert return_req.reason == RefundReason.PRODUCT_DEFECTIVE
        mock_transition.assert_called_with(
            order_id=1,
            to_status=OrderStatus.RETURN_REQUESTED,
            changed_by_user_id=1,
            reason="Return requested: Broken item",
        )


@pytest.mark.async_with_db
async def test_approve_return_success():
    """Test admin approval of return."""
    db = AsyncMock()
    order = Order(id=1, user_id=1, status=OrderStatus.RETURN_REQUESTED)
    return_req = OrderReturnRequest(id=10, order_id=1, user_id=1)

    # Setup mocks
    mock_res = MagicMock()
    mock_res.scalar_one_or_none.side_effect = [order, return_req]
    db.execute.return_value = mock_res

    service = OrderService(db)

    with patch.object(
        service.state_machine, "transition", AsyncMock()
    ) as mock_transition:
        await service.approve_return(
            order_id=1,
            return_request_id=10,
            approved_by_user_id=99,
            admin_notes="Approved",
        )

        mock_transition.assert_called_with(
            order_id=1,
            to_status=OrderStatus.RETURN_APPROVED,
            changed_by_user_id=99,
            reason="Return approved: Approved",
        )
