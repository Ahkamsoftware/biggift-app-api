"""
Cleanup & Recovery Service

Background logic for maintaining system health.
- Purges stale DRAFT orders.
- Reconciles PENDING_PAYMENT orders with Gateway.
- Expires abandoned orders to release inventory.
"""

import logging
from datetime import datetime, timedelta
from typing import Dict
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_

from app.orders.models import Order
from app.orders.enums import OrderStatus, PaymentStatus
from app.orders.state_machine import OrderStateMachine
from app.orders.payment_service import payment_gateway_service

logger = logging.getLogger(__name__)


class CleanupService:
    """
    Service for periodic maintenance and financial reconciliation.
    """

    def __init__(self, db: AsyncSession):
        self.db = db
        self.state_machine = OrderStateMachine(db)

    async def purge_stale_carts(self, days: int = 30) -> int:
        """
        Hard delete DRAFT orders that haven't been touched in X days.
        """
        threshold = datetime.utcnow() - timedelta(days=days)

        result = await self.db.execute(
            select(Order).where(
                and_(Order.status == OrderStatus.DRAFT, Order.updated_at < threshold)
            )
        )
        stale_orders = result.scalars().all()

        count = 0
        for order in stale_orders:
            await self.db.delete(order)
            count += 1

        await self.db.commit()
        return count

    async def reconcile_and_expire_orders(self, hours: int = 2) -> Dict[str, int]:
        """
        Polls the gateway for PENDING_PAYMENT orders older than threshold.
        - If Paid at Gateway: Moves to PAYMENT_CONFIRMED (Recovery).
        - If Not Paid: Moves to CANCELLED (Expiry).
        """
        threshold = datetime.utcnow() - timedelta(hours=hours)

        result = await self.db.execute(
            select(Order).where(
                and_(
                    Order.status == OrderStatus.PENDING_PAYMENT,
                    Order.updated_at < threshold,
                )
            )
        )
        stale_orders = result.scalars().all()

        stats = {"recovered": 0, "cancelled": 0, "failed": 0}

        for order in stale_orders:
            if not order.razorpay_order_id:
                # No gateway link, safe to cancel
                await self._expire_order(order, "No Gateway ID found")
                stats["cancelled"] += 1
                continue

            try:
                # 1. Check status with Razorpay (Part 9 Mitigation)
                gateway_status = await payment_gateway_service.get_order_status(
                    order.razorpay_order_id
                )

                if gateway_status == "paid":
                    # 2. Recover the order (Webhook missed or failed)
                    await self._recover_order(order)
                    stats["recovered"] += 1
                else:
                    # 3. Expire the order (Part 6 Requirement)
                    await self._expire_order(order, f"Gateway Status: {gateway_status}")
                    stats["cancelled"] += 1

            except Exception as e:
                logger.error(
                    f"Reconciliation failed for Order {order.order_number}: {str(e)}"
                )
                stats["failed"] += 1

        await self.db.commit()
        return stats

    async def flag_stuck_orders(
        self, processing_days: int = 5, shipping_days: int = 7
    ) -> int:
        """
        Detects orders stuck in PROCESSING or SHIPPED states and notifies vendors.
        """
        now = datetime.utcnow()
        count = 0

        # Check PROCESSING
        proc_threshold = now - timedelta(days=processing_days)
        proc_result = await self.db.execute(
            select(Order).where(
                and_(
                    Order.status == OrderStatus.PROCESSING,
                    Order.updated_at < proc_threshold,
                )
            )
        )
        for order in proc_result.scalars().all():
            logger.warning(
                f"Order {order.order_number} STUCK in PROCESSING since {order.updated_at}"
            )
            await self._notify_vendor_stuck_order(order, "PROCESSING", processing_days)
            count += 1

        # Check SHIPPED
        ship_threshold = now - timedelta(days=shipping_days)
        ship_result = await self.db.execute(
            select(Order).where(
                and_(
                    Order.status == OrderStatus.SHIPPED,
                    Order.updated_at < ship_threshold,
                )
            )
        )
        for order in ship_result.scalars().all():
            logger.warning(
                f"Order {order.order_number} STUCK in SHIPPED since {order.updated_at}"
            )
            await self._notify_vendor_stuck_order(order, "SHIPPED", shipping_days)
            count += 1

        return count

    async def _notify_vendor_stuck_order(self, order: Order, stage: str, days: int):
        """Find vendor contacts and send nudge email."""
        from app.core.email import email_service, EmailRequest
        from app.products.models import Product
        from app.profiles.models import VendorProfile
        from app.users.models import User
        from app.orders.models import OrderItem

        vendor_id = order.vendor_id

        # If normal user order (no direct vendor_id), infer from first item
        if not vendor_id:
            # Join OrderItem -> Product to get vendor_id
            item_result = await self.db.execute(
                select(Product.vendor_id)
                .join(OrderItem, OrderItem.product_id == Product.id)
                .where(OrderItem.order_id == order.id)
                .limit(1)
            )
            vendor_id = item_result.scalar_one_or_none()

        if not vendor_id:
            logger.warning(
                f"Could not resolve vendor for Stuck Order {order.order_number}"
            )
            return

        # Find Vendor Admin Emails
        admins_result = await self.db.execute(
            select(User.email)
            .join(VendorProfile, VendorProfile.user_id == User.id)
            .where(VendorProfile.vendor_id == vendor_id)
        )
        admin_emails = admins_result.scalars().all()

        if not admin_emails:
            logger.warning(f"No admins found for Vendor {vendor_id}")
            return

        subject = f"ACTION REQUIRED: Order {order.order_number} Stuck in {stage}"
        content = f"""
        <h2>Order Delayed Alert</h2>
        <p>Order <strong>{order.order_number}</strong> has been in <strong>{stage}</strong> state for more than {days} days.</p>
        <p>Please update the status or contact support immediately.</p>
        <hr>
        <p>BigGift Operations</p>
        """

        for email in admin_emails:
            email_req = EmailRequest(
                to=email,
                subject=subject,
                html_body=content,
                tags={"type": "stuck_order_nudge"},
            )
            await email_service.send_email(email_req)

    async def _recover_order(self, order: Order):
        """Finalizes an order that was paid but skipped the webhook."""
        if not order.razorpay_order_id:
            logger.warning(
                f"Cannot recover Order {order.order_number}: No Razorpay Order ID found."
            )
            return

        # Fetch payment details to get payment_id
        payments_data = await payment_gateway_service.get_order_payments(
            order.razorpay_order_id
        )

        if payments_data.get("items"):
            # Use the latest successful payment
            payment = payments_data["items"][0]
            order.razorpay_payment_id = payment["id"]
            order.payment_status = PaymentStatus.CAPTURED

        await self.state_machine.transition(
            order_id=order.id,
            to_status=OrderStatus.PAYMENT_CONFIRMED,
            changed_by_user_id=0,
            reason="System: Order recovered via gateway polling reconciliation",
        )
        logger.info(f"Order {order.order_number} RECOVERED via polling.")

    async def _expire_order(self, order: Order, reason: str):
        """Terminal cancellation of a stale unpaid order."""
        await self.state_machine.transition(
            order_id=order.id,
            to_status=OrderStatus.CANCELLED,
            changed_by_user_id=0,
            reason=f"System Expiry: {reason}",
        )
        logger.info(f"Order {order.order_number} EXPIRED.")

    async def auto_complete_orders(self, days_after_delivery: int = 7) -> int:
        """
        Automatically moves DELIVERED orders to COMPLETED after X days.
        This closes the return window.
        """
        threshold = datetime.utcnow() - timedelta(days=days_after_delivery)

        # Find eligible orders
        # We look for DELIVERED orders where actual_delivery_date is older than threshold
        # If actual_delivery_date is missing (legacy/error), we use updated_at as fallback
        result = await self.db.execute(
            select(Order).where(
                and_(
                    Order.status == OrderStatus.DELIVERED,
                    Order.actual_delivery_date <= threshold,
                )
            )
        )
        eligible_orders = result.scalars().all()

        count = 0
        for order in eligible_orders:
            try:
                await self.state_machine.transition(
                    order_id=order.id,
                    to_status=OrderStatus.COMPLETED,
                    changed_by_user_id=0,  # System User
                    reason=f"System: Auto-completed after {days_after_delivery} days return window",
                )
                count += 1
                logger.info(f"Order {order.order_number} AUTO-COMPLETED.")
            except Exception as e:
                logger.error(f"Failed to auto-complete Order {order.order_number}: {e}")

        await self.db.commit()
        return count
