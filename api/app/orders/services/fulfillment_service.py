from datetime import datetime
from typing import List, Optional
from sqlalchemy import select
from sqlalchemy.orm import joinedload
from app.orders.services.base_service import BaseOrderService
from app.orders.models import Order, OrderDeliveryExtension
from app.orders.enums import OrderStatus, CustomizationApprovalStatus
from app.core.exceptions import BusinessRuleViolation
from app.core.config import settings
from app.products.enums import StockTransactionType

class OrderFulfillmentService(BaseOrderService):
    async def ship_order(
        self,
        order_id: int,
        user_id: int,
        courier_name: str,
        tracking_number: str,
        tracking_url: Optional[str] = None,
    ) -> Order:
        order = await self.db.get(Order, order_id)
        if not order:
            raise BusinessRuleViolation("Order not found")
        order.courier_name = courier_name
        order.tracking_number = tracking_number
        order.tracking_url = tracking_url
        await self.state_machine.transition(
            order_id=order_id,
            to_status=OrderStatus.SHIPPED,
            changed_by_user_id=user_id,
            reason=f"Shipped via {courier_name}",
        )
        return order

    async def update_production_status(self, order_id: int, to_status: OrderStatus, user_id: int, notes: Optional[str] = None) -> Order:
        await self.state_machine.transition(order_id=order_id, to_status=to_status, changed_by_user_id=user_id, reason=notes or f"Status: {to_status}")
        return await self.db.get(Order, order_id)

    async def update_delivery_tracking(self, order_id: int, courier_name: str, tracking_number: str, user_id: int) -> Order:
        order = await self.db.get(Order, order_id)
        if not order: raise BusinessRuleViolation("Order not found")
        order.courier_name, order.tracking_number = courier_name, tracking_number
        return order

    async def deliver_order(self, order_id: int, user_id: int) -> Order:
        await self.state_machine.transition(order_id=order_id, to_status=OrderStatus.DELIVERED, changed_by_user_id=user_id, reason="Delivered")
        return await self.db.get(Order, order_id)

    async def complete_order(self, order_id: int, user_id: int) -> Order:
        await self.state_machine.transition(order_id=order_id, to_status=OrderStatus.COMPLETED, changed_by_user_id=user_id, reason="Completed")
        order = await self.db.get(Order, order_id)
        if order:
            # Award loyalty points based on externalized configuration
            points = int((order.total_amount // 100) * settings.LOYALTY_POINTS_PER_100_CURRENCY)
            if points > 0:
                from app.profiles.services import profile_service
                await profile_service.award_loyalty_points(order.user_id, points, self.db)
        return order

    async def cancel_order(self, order_id: int, user_id: int, reason: str) -> Order:
        order = await self.db.get(Order, order_id, options=[joinedload(Order.items)])
        if not order:
            raise BusinessRuleViolation("Order not found")
        if not self.state_machine.can_cancel(order):
            raise BusinessRuleViolation("Cancellation not allowed")
        await self._restore_stock(order)
        await self.state_machine.transition(order_id=order_id, to_status=OrderStatus.CANCELLED, changed_by_user_id=user_id, reason=f"Cancelled: {reason}")
        return order

    async def extend_delivery(self, order_id: int, new_delivery_date: datetime, extended_by_user_id: int, reason: str) -> OrderDeliveryExtension:
        order = await self.db.get(Order, order_id)
        if not order: raise BusinessRuleViolation("Order not found")
        original_date = order.expected_delivery_date or datetime.now()
        extension = OrderDeliveryExtension(
            order_id=order_id,
            original_delivery_date=original_date,
            new_delivery_date=new_delivery_date,
            extension_days=(new_delivery_date - original_date).days,
            requested_by_user_id=extended_by_user_id,
            reason=reason
        )
        self.db.add(extension)
        order.expected_delivery_date = new_delivery_date
        return extension

    async def extend_delivery_date(self, order_id: int, new_date: datetime, changed_by_user_id: int, reason: Optional[str] = None) -> Order:
        order = await self.db.get(Order, order_id)
        if not order: raise BusinessRuleViolation("Order not found")
        order.expected_delivery_date = new_date
        return order

    async def _restore_stock(self, order: Order):
        from app.products.stock_service import StockService
        stock_service = StockService(self.db)
        for item in order.items:
            if item.variant_id:
                await stock_service.update_stock_manual(variant_id=item.variant_id, change_amount=item.quantity, transaction_type=StockTransactionType.RETURN, reason="Order cancelled", reference_id=f"ORD-{order.id}")
