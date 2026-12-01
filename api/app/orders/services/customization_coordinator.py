from typing import List, Optional
from app.orders.services.base_service import BaseOrderService
from app.orders.models import Order
from app.orders.enums import OrderStatus, CustomizationApprovalStatus
from app.core.exceptions import BusinessRuleViolation

class OrderCustomizationCoordinator(BaseOrderService):
    async def approve_customization(self, order_id: int, user_id: int) -> Order:
        """Approve customization and move order to processing."""
        await self.state_machine.transition(
            order_id=order_id, 
            to_status=OrderStatus.PROCESSING, 
            changed_by_user_id=user_id, 
            reason="Customization approved"
        )
        order = await self.db.get(Order, order_id)
        if order:
            order.customization_approval_status = CustomizationApprovalStatus.APPROVED
            order.customization_rejection_reason = None
        return order

    async def reject_customization(self, order_id: int, user_id: int, reason: str) -> Order:
        """Reject customization and move order to CUSTOMIZATION_REJECTED."""
        await self.state_machine.transition(
            order_id=order_id, 
            to_status=OrderStatus.CUSTOMIZATION_REJECTED, 
            changed_by_user_id=user_id, 
            reason=f"Customization rejected: {reason}"
        )
        order = await self.db.get(Order, order_id)
        if order:
            order.customization_approval_status = CustomizationApprovalStatus.REJECTED
            order.customization_rejection_reason = reason
        return order

    async def request_clarification(self, order_id: int, user_id: int, note: str) -> Optional[Order]:
        order = await self.db.get(Order, order_id)
        if not order:
            raise BusinessRuleViolation(f"Order {order_id} not found")
        order.customization_approval_status = CustomizationApprovalStatus.CLARIFICATION_REQUESTED
        order.customization_rejection_reason = note
        return order

    async def submit_clarification(self, order_id: int, user_id: int, updated_data: List[dict]) -> Optional[Order]:
        """User submits clarification/updates for customization."""
        order = await self.db.get(Order, order_id)
        if not order:
            raise BusinessRuleViolation(f"Order {order_id} not found")
        
        # Here we would typically update the actual customization JSON in OrderItems
        # This implementation assumes the caller (facade) handles the data updates 
        # or we could implement it here if we load items.
        
        order.customization_approval_status = CustomizationApprovalStatus.PENDING
        order.customization_rejection_reason = None
        
        # Optionally move back to a specific state if needed
        # await self.state_machine.transition(...)
        
        return order
