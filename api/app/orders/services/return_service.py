from app.orders.services.base_service import BaseOrderService
from app.orders.models import Order, OrderReturnRequest
from app.orders.enums import OrderStatus, RefundReason
from app.core.exceptions import BusinessRuleViolation


class OrderReturnService(BaseOrderService):
    async def submit_return_request(
        self, order_id: int, user_id: int, reason: RefundReason, description: str
    ) -> OrderReturnRequest:
        order = await self.db.get(Order, order_id)
        if (
            not order
            or order.user_id != user_id
            or order.status != OrderStatus.DELIVERED
        ):
            raise BusinessRuleViolation("Order not eligible for return")
        request = OrderReturnRequest(
            order_id=order_id, user_id=user_id, reason=reason, description=description
        )
        self.db.add(request)
        await self.state_machine.transition(
            order_id=order_id,
            to_status=OrderStatus.RETURN_REQUESTED,
            changed_by_user_id=user_id,
            reason="Return requested",
        )
        return request

    async def process_return_review(
        self, return_request_id: int, user_id: int, approved: bool, notes: str
    ) -> Order:
        request = await self.db.get(OrderReturnRequest, return_request_id)
        if not request:
            raise BusinessRuleViolation("Request not found")
        order_id = request.order_id
        to_status = (
            OrderStatus.RETURN_APPROVED if approved else OrderStatus.RETURN_REJECTED
        )
        await self.state_machine.transition(
            order_id=order_id,
            to_status=to_status,
            changed_by_user_id=user_id,
            reason=notes,
        )
        return await self.db.get(Order, order_id)

    async def mark_return_received(
        self, order_id: int, user_id: int, notes: str
    ) -> Order:
        await self.state_machine.transition(
            order_id=order_id,
            to_status=OrderStatus.RETURN_RECEIVED,
            changed_by_user_id=user_id,
            reason=notes or "Received",
        )
        return await self.db.get(Order, order_id)

    async def inspect_return(
        self, order_id: int, user_id: int, approved: bool, notes: str
    ) -> Order:
        to_status = (
            OrderStatus.RETURN_INSPECTED if approved else OrderStatus.RETURN_REJECTED
        )
        await self.state_machine.transition(
            order_id=order_id,
            to_status=to_status,
            changed_by_user_id=user_id,
            reason=notes,
        )
        return await self.db.get(Order, order_id)
