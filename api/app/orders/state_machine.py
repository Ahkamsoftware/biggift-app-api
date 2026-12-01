"""
Order State Machine Service

Centralized state transition logic with strict validation.
ALL order status changes MUST go through this service.

Direct status updates are FORBIDDEN and will cause audit/financial corruption.
"""

from datetime import datetime
from typing import Optional, Dict, Set
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.orders.models import Order, OrderStateHistory
from app.orders.enums import OrderStatus, CustomizationApprovalStatus
from app.core.exceptions import BusinessRuleViolation


class OrderStateMachine:
    """
    State machine for order status transitions.

    Enforces:
    - Valid state transitions only
    - Audit trail for every change
    - Business rule validation
    - Immutability of terminal states
    """

    # Define allowed state transitions
    # Key: current state, Value: set of allowed next states
    ALLOWED_TRANSITIONS: Dict[OrderStatus, Set[OrderStatus]] = {
        OrderStatus.DRAFT: {
            OrderStatus.PENDING_PAYMENT,
            OrderStatus.CANCELLED,
        },
        OrderStatus.PENDING_PAYMENT: {
            OrderStatus.PENDING_PAYMENT,
            OrderStatus.PAYMENT_CONFIRMED,
            OrderStatus.PAYMENT_FAILED,
            OrderStatus.CANCELLED,
        },
        OrderStatus.PAYMENT_FAILED: {
            OrderStatus.PENDING_PAYMENT,  # Retry payment
            OrderStatus.CANCELLED,
        },
        OrderStatus.PAYMENT_CONFIRMED: {
            OrderStatus.CUSTOMIZATION_PENDING_APPROVAL,  # If customizable
            OrderStatus.PROCESSING,  # If non-customizable
            OrderStatus.CANCELLED,  # User cancels before processing
        },
        OrderStatus.CUSTOMIZATION_PENDING_APPROVAL: {
            OrderStatus.PROCESSING,  # Approved
            OrderStatus.CUSTOMIZATION_REJECTED,  # Rejected
            OrderStatus.CANCELLED,  # User cancels during approval
        },
        OrderStatus.CUSTOMIZATION_REJECTED: {
            OrderStatus.REFUNDED,  # Auto-refund
        },
        OrderStatus.PROCESSING: {
            OrderStatus.IN_PRODUCTION,
            OrderStatus.QUALITY_CHECK,
            OrderStatus.SHIPPED,  # Vendor dispatches
            # NO CANCELLATION ALLOWED
        },
        OrderStatus.IN_PRODUCTION: {
            OrderStatus.QUALITY_CHECK,
            OrderStatus.SHIPPED,
        },
        OrderStatus.QUALITY_CHECK: {
            OrderStatus.SHIPPED,
        },
        OrderStatus.SHIPPED: {
            OrderStatus.DELIVERED,  # Courier confirms
            # NO CANCELLATION ALLOWED
        },
        OrderStatus.DELIVERED: {
            OrderStatus.COMPLETED,  # Final closure
            OrderStatus.RETURN_REQUESTED,  # User requests return
        },
        OrderStatus.RETURN_REQUESTED: {
            OrderStatus.RETURN_APPROVED,
            OrderStatus.RETURN_REJECTED,
        },
        OrderStatus.RETURN_APPROVED: {
            OrderStatus.RETURN_RECEIVED,
            OrderStatus.REFUNDED,  # Legacy support or immediate refund
        },
        OrderStatus.RETURN_RECEIVED: {
            OrderStatus.RETURN_INSPECTED,
        },
        OrderStatus.RETURN_INSPECTED: {
            OrderStatus.REFUNDED,
            OrderStatus.RETURN_REJECTED,
        },
        OrderStatus.RETURN_REJECTED: {
            OrderStatus.COMPLETED,  # If rejected, order is effectively completed unless appealed
        },
        # Terminal states
        OrderStatus.CANCELLED: set(),
        OrderStatus.REFUNDED: set(),
        OrderStatus.COMPLETED: set(),
    }

    # Terminal states that cannot transition further
    TERMINAL_STATES = {
        OrderStatus.DELIVERED,
        OrderStatus.COMPLETED,
        OrderStatus.CANCELLED,
        OrderStatus.REFUNDED,
    }

    # States where cancellation is forbidden
    NO_CANCELLATION_STATES = {
        OrderStatus.PROCESSING,
        OrderStatus.SHIPPED,
        OrderStatus.DELIVERED,
    }

    def __init__(self, db: AsyncSession):
        self.db = db

    async def transition(
        self,
        order_id: int,
        to_status: OrderStatus,
        changed_by_user_id: int,
        reason: Optional[str] = None,
        metadata: Optional[dict] = None,
    ) -> Order:
        """
        Transition order to new status with validation.

        Args:
            order_id: Order ID
            to_status: Target status
            changed_by_user_id: User making the change
            reason: Optional reason for transition
            metadata: Optional additional context

        Returns:
            Updated order

        Raises:
            BusinessRuleViolation: If transition is invalid
        """
        # Fetch order
        result = await self.db.execute(select(Order).where(Order.id == order_id))
        order = result.scalar_one_or_none()

        if not order:
            raise BusinessRuleViolation(f"Order {order_id} not found")

        from_status = order.status

        # Validate transition
        self._validate_transition(from_status, to_status, order)

        # Create state history record
        history = OrderStateHistory(
            order_id=order_id,
            from_status=from_status,
            to_status=to_status,
            changed_by_user_id=changed_by_user_id,
            reason=reason,
            extra_data=metadata,
        )
        self.db.add(history)

        # Update order status
        order.status = to_status
        order.updated_at = datetime.utcnow()

        # Handle side effects
        await self._handle_side_effects(order, from_status, to_status, reason)

        # NOTE: Do NOT commit here. Callers own the transaction boundary.
        # Routes use transactional() context manager; webhook handlers commit explicitly.
        await self.db.flush()  # Make changes visible within the current transaction

        return order

    def _validate_transition(
        self, from_status: OrderStatus, to_status: OrderStatus, order: Order
    ) -> None:
        """
        Validate if transition is allowed.

        Raises:
            BusinessRuleViolation: If transition is invalid
        """
        # Check if transition is allowed
        allowed_next_states = self.ALLOWED_TRANSITIONS.get(from_status, set())

        if to_status not in allowed_next_states:
            raise BusinessRuleViolation(
                f"Invalid state transition: {from_status} -> {to_status}. "
                f"Allowed transitions from {from_status}: {allowed_next_states}"
            )

        # Additional business rule validations

        # Cannot transition to CUSTOMIZATION_PENDING_APPROVAL if not customizable
        if to_status == OrderStatus.CUSTOMIZATION_PENDING_APPROVAL:
            if not order.has_customization:
                raise BusinessRuleViolation(
                    "Cannot transition to CUSTOMIZATION_PENDING_APPROVAL: "
                    "order has no customizable items"
                )

        # Cannot transition to PROCESSING from PAYMENT_CONFIRMED if customization pending
        if (
            from_status == OrderStatus.PAYMENT_CONFIRMED
            and to_status == OrderStatus.PROCESSING
            and order.has_customization
            and order.customization_approval_status
            != CustomizationApprovalStatus.APPROVED
        ):
            raise BusinessRuleViolation(
                "Cannot transition to PROCESSING: customization approval required"
            )

    async def _handle_side_effects(
        self,
        order: Order,
        from_status: OrderStatus,
        to_status: OrderStatus,
        reason: Optional[str] = None,
    ) -> None:
        """
        Handle side effects of state transitions.

        Examples:
        - Update delivery status
        - Trigger notifications
        - Update payment status
        """
        # Update delivery status based on order status
        if to_status == OrderStatus.SHIPPED:
            from app.orders.enums import DeliveryStatus

            order.delivery_status = DeliveryStatus.IN_TRANSIT

        elif to_status == OrderStatus.DELIVERED:
            from app.orders.enums import DeliveryStatus

            order.delivery_status = DeliveryStatus.DELIVERED
            order.actual_delivery_date = datetime.utcnow()

        elif to_status == OrderStatus.COMPLETED:
            order.completed_at = datetime.utcnow()

        # Mark refund flag and sync payment status
        elif to_status == OrderStatus.REFUNDED:
            from app.orders.enums import PaymentStatus

            order.is_refunded = True
            order.payment_status = PaymentStatus.REFUNDED
            if not order.refunded_at:
                order.refunded_at = datetime.utcnow()

        elif to_status == OrderStatus.CANCELLED:
            from app.orders.enums import PaymentStatus

            # If it was already paid, it should be marked as REFUNDED at the payment level
            # (OrderService.cancel_order handles the actual financial refund)
            if order.payment_status == PaymentStatus.CAPTURED:
                order.payment_status = PaymentStatus.REFUNDED

        # Trigger Notifications
        await self._trigger_notifications(order, to_status, reason)

    async def _trigger_notifications(
        self, order: Order, to_status: OrderStatus, reason: Optional[str] = None
    ):
        """Helper to send notifications for specific state changes."""
        from app.notifications.service import notification_service
        from app.users.models import User
        from sqlalchemy import select

        # Get user email
        result = await self.db.execute(select(User).where(User.id == order.user_id))
        user = result.scalar_one_or_none()
        if not user or not user.email:
            return

        if to_status == OrderStatus.CANCELLED:
            await notification_service.notify_order_cancelled(
                db=self.db,
                to_email=user.email,
                order_number=order.order_number,
                reason=reason or "User cancelled",
                user_id=order.user_id,
            )
        elif to_status == OrderStatus.REFUNDED:
            await notification_service.notify_order_refund_processed(
                db=self.db,
                to_email=user.email,
                order_number=order.order_number,
                amount=str(order.refund_amount or order.total_amount),
                user_id=order.user_id,
            )
        elif to_status == OrderStatus.PAYMENT_CONFIRMED:
            await notification_service.notify_order_confirmed(
                db=self.db,
                to_email=user.email,
                order_number=order.order_number,
                user_id=order.user_id,
            )
        elif to_status == OrderStatus.SHIPPED:
            await notification_service.notify_order_shipped(
                db=self.db,
                to_email=user.email,
                order_number=order.order_number,
                tracking_number=order.tracking_number or "N/A",
                user_id=order.user_id,
            )
        elif to_status == OrderStatus.DELIVERED:
            await notification_service.notify_order_delivered(
                db=self.db,
                to_email=user.email,
                order_number=order.order_number,
                user_id=order.user_id,
            )
        elif to_status == OrderStatus.RETURN_REQUESTED:
            await notification_service.notify_return_requested(
                db=self.db,
                to_email=user.email,
                order_number=order.order_number,
                user_id=order.user_id,
            )
        elif to_status == OrderStatus.RETURN_APPROVED:
            await notification_service.notify_return_approved(
                db=self.db,
                to_email=user.email,
                order_number=order.order_number,
                user_id=order.user_id,
            )
        elif to_status == OrderStatus.RETURN_REJECTED:
            await notification_service.notify_return_rejected(
                db=self.db,
                to_email=user.email,
                order_number=order.order_number,
                reason=reason or "Does not meet return criteria",
                user_id=order.user_id,
            )

    def can_cancel(self, order: Order) -> bool:
        """
        Check if order can be cancelled.

        Returns:
            True if cancellation is allowed
        """
        return order.status not in self.NO_CANCELLATION_STATES

    def can_refund(self, order: Order) -> bool:
        """
        Check if order can be refunded.

        Returns:
            True if refund is allowed
        """
        # Can refund if:
        # 1. Payment confirmed but not yet processing
        # 2. Customization rejected
        # 3. Delivered (return policy)

        refundable_states = {
            OrderStatus.PAYMENT_CONFIRMED,
            OrderStatus.CUSTOMIZATION_PENDING_APPROVAL,
            OrderStatus.CUSTOMIZATION_REJECTED,
            OrderStatus.DELIVERED,
        }

        return order.status in refundable_states and not order.is_refunded

    def get_allowed_transitions(self, current_status: OrderStatus) -> Set[OrderStatus]:
        """
        Get allowed transitions from current status.

        Returns:
            Set of allowed next states
        """
        return self.ALLOWED_TRANSITIONS.get(current_status, set())
