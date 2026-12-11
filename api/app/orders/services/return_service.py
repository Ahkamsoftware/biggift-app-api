from datetime import datetime, timedelta
from typing import List, Optional

from app.orders.services.base_service import BaseOrderService
from app.orders.models import Order, OrderReturnRequest
from app.orders.enums import OrderStatus, RefundReason
from app.core.exceptions import BusinessRuleViolation

# Customers can ask for a return up to this many days after delivery.
RETURN_WINDOW_DAYS = 7


class OrderReturnService(BaseOrderService):
    async def submit_return_request(
        self,
        order_id: int,
        user_id: int,
        reason: RefundReason,
        description: str,
        proof_media_urls: Optional[List[str]] = None,
    ) -> OrderReturnRequest:
        order = await self.db.get(Order, order_id)
        if (
            not order
            or order.user_id != user_id
            or order.status != OrderStatus.DELIVERED
        ):
            raise BusinessRuleViolation("Order not eligible for return")
        delivered_at = order.actual_delivery_date
        if delivered_at is not None:
            if delivered_at.tzinfo is not None:
                delivered_at = delivered_at.replace(tzinfo=None)
            if datetime.utcnow() - delivered_at > timedelta(days=RETURN_WINDOW_DAYS):
                raise BusinessRuleViolation(
                    f"Returns must be requested within {RETURN_WINDOW_DAYS} days of delivery"
                )
        request = OrderReturnRequest(
            order_id=order_id,
            user_id=user_id,
            reason=reason,
            description=description,
            proof_media_urls=proof_media_urls or None,
        )
        self.db.add(request)
        await self.state_machine.transition(
            order_id=order_id,
            to_status=OrderStatus.RETURN_REQUESTED,
            changed_by_user_id=user_id,
            reason=f"Return requested: {description}" if description else "Return requested",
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
        request.admin_notes = notes
        request.reviewed_by_id = user_id
        request.reviewed_at = datetime.utcnow()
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
