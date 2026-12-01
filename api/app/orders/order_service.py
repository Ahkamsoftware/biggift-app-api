import logging
from datetime import datetime
from typing import List, Optional, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from app.orders.models import Order, OrderPaymentRefund, OrderReturnRequest, OrderDeliveryExtension
from app.orders.enums import OrderStatus
from app.core.resiliency import retry, CircuitBreaker
from app.core.exceptions import BusinessRuleViolation
from app.orders.services import (
    OrderCreationService,
    OrderPaymentService,
    OrderFulfillmentService,
    OrderReturnService,
    OrderQueryService,
    OrderCustomizationCoordinator
)

logger = logging.getLogger(__name__)
payment_circuit_breaker = CircuitBreaker(failure_threshold=5, recovery_timeout=60)

class OrderService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.creation_service = OrderCreationService(db)
        self.payment_service = OrderPaymentService(db)
        self.fulfillment_service = OrderFulfillmentService(db)
        self.return_service = OrderReturnService(db)
        self.query_service = OrderQueryService(db)
        self.customization_coordinator = OrderCustomizationCoordinator(db)

    async def create_order(self, *args, **kwargs) -> Order:
        return await self.creation_service.create_order(*args, **kwargs)

    async def initiate_payment(self, *args, **kwargs) -> Dict:
        return await self.initiate_unified_payment(*args, **kwargs)

    @retry(exceptions=(Exception,), tries=2, delay=1)
    async def confirm_payment(self, *args, **kwargs) -> Order:
        return await self.payment_service.confirm_payment(*args, **kwargs)

    async def initiate_unified_payment(
        self, order_id: int | str, user_id: int, profile: Optional[Any] = None, use_points: bool = True
    ) -> Dict:
        return await self.payment_service.initiate_unified_payment(
            order_id, user_id, profile, use_points
        )

    async def complete_wallet_payment(self, *args, **kwargs) -> Order:
        return await self.payment_service.complete_wallet_payment(*args, **kwargs)

    async def approve_customization(self, *args, **kwargs) -> Order:
        return await self.customization_coordinator.approve_customization(*args, **kwargs)

    async def reject_customization(self, *args, **kwargs) -> Order:
        return await self.customization_coordinator.reject_customization(*args, **kwargs)

    async def cancel_order(self, *args, **kwargs) -> Order:
        return await self.fulfillment_service.cancel_order(*args, **kwargs)

    async def extend_delivery(self, *args, **kwargs) -> OrderDeliveryExtension:
        return await self.fulfillment_service.extend_delivery(*args, **kwargs)

    async def ship_order(self, *args, **kwargs) -> Order:
        return await self.fulfillment_service.ship_order(*args, **kwargs)

    async def update_production_status(self, *args, **kwargs) -> Order:
        return await self.fulfillment_service.update_production_status(*args, **kwargs)

    async def update_delivery_tracking(self, *args, **kwargs) -> Order:
        return await self.fulfillment_service.update_delivery_tracking(*args, **kwargs)

    async def deliver_order(self, *args, **kwargs) -> Order:
        return await self.fulfillment_service.deliver_order(*args, **kwargs)

    async def complete_order(self, *args, **kwargs) -> Order:
        return await self.fulfillment_service.complete_order(*args, **kwargs)

    async def process_refund(self, *args, **kwargs) -> OrderPaymentRefund:
        return await self.payment_service.process_refund(*args, **kwargs)

    async def approve_large_refund(self, *args, **kwargs) -> OrderPaymentRefund:
        return await self.payment_service.approve_large_refund(*args, **kwargs)

    async def reject_large_refund(self, *args, **kwargs) -> OrderPaymentRefund:
        return await self.payment_service.reject_large_refund(*args, **kwargs)

    async def submit_return_request(self, *args, **kwargs) -> OrderReturnRequest:
        return await self.return_service.submit_return_request(*args, **kwargs)

    async def process_return_review(self, *args, **kwargs) -> Order:
        return await self.return_service.process_return_review(*args, **kwargs)

    async def request_customization_clarification(self, *args, **kwargs):
        return await self.customization_coordinator.request_clarification(*args, **kwargs)

    async def submit_customization_clarification(self, *args, **kwargs):
        return await self.customization_coordinator.submit_clarification(*args, **kwargs)

    async def list_orders(self, *args, **kwargs) -> dict:
        return await self.query_service.list_orders(*args, **kwargs)

    async def list_user_orders(self, *args, **kwargs) -> dict:
        return await self.query_service.list_user_orders(*args, **kwargs)

    async def mark_return_received(self, *args, **kwargs) -> Order:
        return await self.return_service.mark_return_received(*args, **kwargs)

    async def inspect_return(self, *args, **kwargs) -> Order:
        return await self.return_service.inspect_return(*args, **kwargs)

    async def _generate_order_number(self, *args, **kwargs) -> str:
        return await self.creation_service._generate_order_number(*args, **kwargs)

    async def extend_delivery_date(self, *args, **kwargs) -> Order:
        return await self.fulfillment_service.extend_delivery_date(*args, **kwargs)

    async def get_order_by_id(self, *args, **kwargs) -> Optional[Order]:
        return await self.query_service.get_order_by_id(*args, **kwargs)

    async def get_order_with_items(self, *args, **kwargs) -> Optional[Order]:
        return await self.query_service.get_order_with_items(*args, **kwargs)

    async def get_order_history(self, *args, **kwargs) -> List:
        return await self.query_service.get_order_history(*args, **kwargs)

    async def get_orders_by_status(self, *args, **kwargs) -> List[Order]:
        return await self.query_service.get_orders_by_status(*args, **kwargs)

    async def get_webhook_logs(self, *args, **kwargs) -> List:
        return await self.query_service.get_webhook_logs(*args, **kwargs)

    async def list_vendor_orders(self, *args, **kwargs) -> dict:
        return await self.query_service.list_vendor_orders(*args, **kwargs)

    async def get_vendor_order_detail(self, *args, **kwargs) -> Optional[Order]:
        return await self.query_service.get_vendor_order_detail(*args, **kwargs)
