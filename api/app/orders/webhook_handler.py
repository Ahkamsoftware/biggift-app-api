"""
Razorpay Webhook Handler

Securely processes asynchronous payment notifications from Razorpay.
Enforces signature verification, idempotency, and amount validation.
"""

from app.core.config import settings
import json
import logging
from typing import Dict, Any, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import datetime

from app.orders.models import Order, WebhookLog, OrderPaymentRefund
from app.orders.enums import OrderStatus, PaymentStatus
from app.orders.state_machine import OrderStateMachine
from app.orders.payment_service import payment_gateway_service
from app.core.exceptions import BusinessRuleViolation
from app.customizations.order_integration import OrderCustomizationIntegration

logger = logging.getLogger(__name__)


class PaymentWebhookHandler:
    """
    Handler for Razorpay webhooks.

    Principles:
    1. Signature verification is non-negotiable.
    2. Idempotency prevents duplicate processing.
    3. Backend is the only source of truth for payment success.
    4. Amount verification prevents "underpayment" attacks.
    5. AUDIT EVERYTHING: Every verified payload is logged.
    """

    def __init__(self, db: AsyncSession):
        self.db = db
        self.state_machine = OrderStateMachine(db)
        self.customization_integration = OrderCustomizationIntegration(db)

    async def handle_webhook(
        self, payload: bytes, signature: str, client_ip: Optional[str] = None
    ) -> bool:
        """
        Main entry point for razorpay webhooks.
        """
        # 1. IP Hardening (Optional layer)
        if client_ip and not settings.is_local:
            if client_ip not in settings.ALLOWED_WEBHOOK_IPS:
                logger.warning(
                    f"Unauthorized IP attempted to call webhook: {client_ip}"
                )
                # We log it but can choose to continue if signature is valid.
                # Strictly speaking, we should reject if security policy is high.
                # return False

        # 2. Verify Signature
        payload_str = payload.decode("utf-8")
        verified = await payment_gateway_service.verify_signature(
            payload_str, signature
        )
        if not verified:
            logger.warning("Invalid Razorpay webhook signature received.")
            return False

        data = json.loads(payload_str)
        event = data.get("event")

        logger.info(f"Processing Razorpay webhook event: {event}")

        # 2. Extract identifiers for logging
        order_id = self._extract_order_id_from_payload(data)

        # 3. Create Audit Log (Verified)
        log = WebhookLog(
            gateway="RAZORPAY",
            event_type=event,
            payload=data,
            order_id=order_id,
        )
        self.db.add(log)
        # Flush here to ensure log is saved even if processing fails later
        await self.db.flush()

        # 4. Route to specific handler
        try:
            if event == "payment.captured":
                return await self._process_payment_captured(data)
            elif event == "payment.failed":
                return await self._process_payment_failed(data)
            elif event == "refund.processed":
                return await self._process_refund_processed(data)

            # Acknowledge other events to stop retries
            return True
        except Exception as e:
            logger.exception(f"Error processing webhook {event}: {str(e)}")
            # Still return True to stop Razorpay from retrying a failed process
            # since we have the log for manual reconciliation.
            return True

    def _extract_order_id_from_payload(self, data: Dict[str, Any]) -> Optional[int]:
        """Attempt to extract internal order ID from notes or identifiers."""
        try:
            payload = data.get("payload", {})
            entity = None
            if "payment" in payload:
                entity = payload["payment"]["entity"]
            elif "refund" in payload:
                entity = payload["refund"]["entity"]

            if entity and "notes" in entity:
                return int(entity["notes"].get("internal_order_id"))
        except (ValueError, TypeError, KeyError):
            pass
        return None

    async def _process_payment_captured(self, data: Dict[str, Any]) -> bool:
        """
        Process a successful payment confirmation.
        """
        payment_data = data["payload"]["payment"]["entity"]
        razorpay_order_id = payment_data["order_id"]
        razorpay_payment_id = payment_data["id"]
        captured_amount_paise = payment_data["amount"]

        # 2. Find Order by Razorpay Order ID (FAST INDEXED LOOKUP)
        result = await self.db.execute(
            select(Order).where(Order.razorpay_order_id == razorpay_order_id)
        )
        order = result.scalar_one_or_none()

        if not order:
            logger.error(f"Order not found for Razorpay Order ID: {razorpay_order_id}")
            return True  # Stop retries for invalid order IDs

        # 3. Idempotency Check
        if order.status == OrderStatus.PAYMENT_CONFIRMED:
            logger.info(f"Order {order.order_number} already confirmed. Skipping.")
            return True

        # 4. Amount Verification (Critical Security Check)
        expected_amount_paise = int(order.total_amount * 100)
        if captured_amount_paise != expected_amount_paise:
            logger.critical(f"AMOUNT MISMATCH for Order {order.order_number}!")
            # Do NOT transition to confirmed. Require manual intervention.
            return True

        # 5. Finalize Order
        order.payment_status = PaymentStatus.CAPTURED
        order.razorpay_payment_id = razorpay_payment_id

        # 6. Transition State
        await self.state_machine.transition(
            order_id=order.id,
            to_status=OrderStatus.PAYMENT_CONFIRMED,
            changed_by_user_id=order.user_id,
            reason="Webhook: Payment captured and verified",
            metadata={"razorpay_payment_id": razorpay_payment_id},
        )

        # 7. Confirm Stock Reservations (Atomic)
        await self._confirm_stock_reservations(order)

        # 8. Freeze Customizations
        if order.has_customization:
            await self.customization_integration.freeze_order_customizations(order.id)

            await self.state_machine.transition(
                order_id=order.id,
                to_status=OrderStatus.CUSTOMIZATION_PENDING_APPROVAL,
                changed_by_user_id=order.user_id,
                reason="Webhook: Customizations locked for approval",
            )

        await self.db.commit()
        logger.info(f"Order {order.order_number} successfully finalized via webhook.")
        return True

    async def _confirm_stock_reservations(self, order: Order) -> None:
        """Confirm existing stock reservations."""
        from app.products.stock_service import StockService
        from app.products.models import StockReservation, StockReservationStatus

        stock_service = StockService(self.db)

        # Find all active reservations for this order
        stmt = select(StockReservation).where(
            StockReservation.order_id == order.id,
            StockReservation.status == StockReservationStatus.ACTIVE,
        )
        result = await self.db.execute(stmt)
        reservations = result.scalars().all()

        for res in reservations:
            await stock_service.confirm_reservation(res.id)

    async def _process_payment_failed(self, data: Dict[str, Any]) -> bool:
        """
        Handle payment failure notification.
        """
        payment_data = data["payload"]["payment"]["entity"]
        razorpay_order_id = payment_data["order_id"]

        result = await self.db.execute(
            select(Order).where(Order.razorpay_order_id == razorpay_order_id)
        )
        order = result.scalar_one_or_none()

        if order and order.status == OrderStatus.PENDING_PAYMENT:
            await self.state_machine.transition(
                order_id=order.id,
                to_status=OrderStatus.PAYMENT_FAILED,
                changed_by_user_id=order.user_id,
                reason=f"Webhook Payment Failed: {payment_data.get('error_description')}",
            )
            await self.db.commit()
            logger.info(
                f"Order {order.order_number} marked as PAYMENT_FAILED via webhook."
            )

        return True

    async def _process_refund_processed(self, data: Dict[str, Any]) -> bool:
        """Handle successful refund confirmation."""
        refund_data = data["payload"]["refund"]["entity"]
        razorpay_refund_id = refund_data["id"]

        # Find local refund record
        result = await self.db.execute(
            select(OrderPaymentRefund).where(
                OrderPaymentRefund.razorpay_refund_id == razorpay_refund_id
            )
        )
        refund_record = result.scalar_one_or_none()

        if refund_record:
            refund_record.refund_status = PaymentStatus.REFUNDED
            refund_record.processed_at = datetime.utcnow()
            await self.db.commit()
            logger.info(f"Refund {razorpay_refund_id} marked as PROCESSED via webhook.")

        return True
