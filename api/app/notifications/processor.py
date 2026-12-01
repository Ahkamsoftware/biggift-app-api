import logging
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.sql import func
from app.notifications.models import Event, NotificationLog
from app.notifications.enums import EventStatus, NotificationStatus, NotificationChannel
from app.notifications.email_provider import EmailProvider

logger = logging.getLogger(__name__)


class NotificationProcessor:
    """
    Core Logic for processing events and generating notifications.
    """

    def __init__(self, email_provider: EmailProvider):
        self.email_provider = email_provider

    async def process_event(self, session: AsyncSession, event: Event):
        """
        Main entry point for processing a single event.
        1. Determine Recipients & Channels
        2. Render Content
        3. Send via Provider
        4. Log Result
        """
        try:
            # Routing Logic
            if event.event_type.startswith("ORDER."):
                await self._handle_order_event(session, event)
            elif event.event_type.startswith("CUSTOMIZATION."):
                await self._handle_customization_event(session, event)
            else:
                logger.warning(
                    f"No specific handler for event type: {event.event_type}"
                )

            # Mark event as processed
            event.status = EventStatus.PROCESSED
            event.processed_at = func.now()

        except Exception as e:
            logger.error(f"Failed to process event {event.id}: {e}")
            event.processing_attempts += 1

            if event.processing_attempts < 3:
                event.status = EventStatus.PENDING
                # Retry schedule (5m, 15m, 30m)
                import datetime

                retry_delay = [300, 900, 1800][event.processing_attempts - 1]
                event.next_retry_at = datetime.datetime.utcnow() + datetime.timedelta(
                    seconds=retry_delay
                )
            else:
                event.status = EventStatus.FAILED
                event.last_error = str(e)

    async def _handle_order_event(self, session: AsyncSession, event: Event):
        """Handle Order events (PLACED, CANCELLED, REFUNDED)."""
        user_email = event.payload.get("user_email")
        order_number = event.payload.get("order_number")
        if not user_email or not order_number:
            logger.warning(f"Missing Payload info for order event {event.id}")
            return

        subject = f"Order {event.event_type.split('.')[-1]}: {order_number}"
        body = f"Event {event.event_type} occurred for order {order_number}"

        msg_id = await self.email_provider.send_email(
            to_email=user_email,
            subject=subject,
            body_html=f"<h1>{subject}</h1><p>{body}</p>",
        )

        log = NotificationLog(
            event_id=event.id,
            recipient_email=user_email,
            channel=NotificationChannel.EMAIL,
            status=NotificationStatus.SENT,
            provider_message_id=msg_id,
        )
        session.add(log)

    async def _handle_customization_event(self, session: AsyncSession, event: Event):
        """Handle Customization events."""
        user_email = event.payload.get("user_email")
        if not user_email:
            return

        msg_id = await self.email_provider.send_email(
            to_email=user_email,
            subject=f"Customization Update: {event.event_type}",
            body_html=f"<p>Your customization had a status change to {event.event_type}</p>",
        )

        log = NotificationLog(
            event_id=event.id,
            recipient_email=user_email,
            channel=NotificationChannel.EMAIL,
            status=NotificationStatus.SENT,
            provider_message_id=msg_id,
        )
        session.add(log)
