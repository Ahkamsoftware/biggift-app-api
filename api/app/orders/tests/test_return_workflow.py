"""Return workflow: customer request and admin review (OrderReturnService)."""

from datetime import datetime, timedelta
from unittest.mock import AsyncMock, MagicMock

import pytest

from app.core.exceptions import BusinessRuleViolation
from app.orders.enums import OrderStatus, RefundReason
from app.orders.models import Order, OrderReturnRequest
from app.orders.order_service import OrderService


def _service(objects: dict) -> OrderService:
    """OrderService over a fake session whose db.get returns objects[(Model, id)]."""
    db = MagicMock()
    db.get = AsyncMock(side_effect=lambda model, pk, **_: objects.get((model, pk)))
    service = OrderService(db)
    service.return_service.state_machine.transition = AsyncMock()
    return service


def _delivered_order(days_ago: int = 1, user_id: int = 1) -> Order:
    return Order(
        id=1,
        user_id=user_id,
        status=OrderStatus.DELIVERED,
        actual_delivery_date=datetime.utcnow() - timedelta(days=days_ago),
    )


async def test_request_return_success():
    service = _service({(Order, 1): _delivered_order()})

    return_req = await service.submit_return_request(
        order_id=1,
        user_id=1,
        reason=RefundReason.PRODUCT_DEFECTIVE,
        description="Broken item",
        proof_media_urls=["http://img.com/broken.jpg"],
    )

    assert return_req.order_id == 1
    assert return_req.reason == RefundReason.PRODUCT_DEFECTIVE
    assert return_req.proof_media_urls == ["http://img.com/broken.jpg"]
    service.db.add.assert_called_once_with(return_req)
    service.return_service.state_machine.transition.assert_awaited_with(
        order_id=1,
        to_status=OrderStatus.RETURN_REQUESTED,
        changed_by_user_id=1,
        reason="Return requested: Broken item",
    )


@pytest.mark.parametrize(
    "order",
    [
        None,  # order does not exist
        _delivered_order(user_id=2),  # someone else's order
        Order(id=1, user_id=1, status=OrderStatus.SHIPPED),  # not delivered yet
        _delivered_order(days_ago=8),  # outside the 7-day window
    ],
    ids=["missing", "not-owner", "not-delivered", "window-expired"],
)
async def test_request_return_rejected(order):
    service = _service({(Order, 1): order} if order else {})

    with pytest.raises(BusinessRuleViolation):
        await service.submit_return_request(
            order_id=1, user_id=1, reason=RefundReason.USER_RETURN, description="x"
        )
    service.db.add.assert_not_called()
    service.return_service.state_machine.transition.assert_not_awaited()


@pytest.mark.parametrize(
    "approved,expected",
    [(True, OrderStatus.RETURN_APPROVED), (False, OrderStatus.RETURN_REJECTED)],
)
async def test_review_return(approved, expected):
    order = Order(id=1, user_id=1, status=OrderStatus.RETURN_REQUESTED)
    return_req = OrderReturnRequest(id=10, order_id=1, user_id=1)
    service = _service({(Order, 1): order, (OrderReturnRequest, 10): return_req})

    result = await service.process_return_review(
        return_request_id=10, user_id=99, approved=approved, notes="Checked photos"
    )

    assert result is order
    assert return_req.reviewed_by_id == 99
    assert return_req.admin_notes == "Checked photos"
    assert return_req.reviewed_at is not None
    service.return_service.state_machine.transition.assert_awaited_with(
        order_id=1, to_status=expected, changed_by_user_id=99, reason="Checked photos"
    )


async def test_review_return_missing_request():
    service = _service({})
    with pytest.raises(BusinessRuleViolation):
        await service.process_return_review(
            return_request_id=404, user_id=99, approved=True, notes=""
        )
