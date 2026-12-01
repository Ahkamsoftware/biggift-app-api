import logging
import asyncio
from datetime import datetime, timedelta
from celery import shared_task
from sqlalchemy import delete
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.db import AsyncSessionLocal
from app.notifications.models import NotificationLog, Event
from app.core.config import settings

logger = logging.getLogger(__name__)

async def _purge_old_technical_logs_async(days_old: int = 60):
    """
    Async implementation of the log purging process.
    Deletes technical logs (notifications, events) older than specified days.
    """
    cutoff_date = datetime.utcnow() - timedelta(days=days_old)
    
    async with AsyncSessionLocal() as db:
        try:
            # 1. Purge Notification Logs
            notif_query = delete(NotificationLog).where(NotificationLog.created_at < cutoff_date)
            await db.execute(notif_query)

            # 2. Purge Events (Outbox table)
            # We should only purge PROCESSED events
            event_query = delete(Event).where(
                and_(
                    Event.created_at < cutoff_date,
                    Event.status == "PROCESSED" # Using string as Enum might be different
                )
            )
            # Wait, I should check the status Enum for Event
            # In notifications/models.py:
            # from app.notifications.enums import EventStatus
            from app.notifications.enums import EventStatus
            
            event_query = delete(Event).where(
                and_(
                    Event.created_at < cutoff_date,
                    Event.status == EventStatus.PROCESSED
                )
            )
            event_result = await db.execute(event_query)

            await db.commit()
            
            logger.info("Purged technical logs (notifications and processed events).")
            return True

        except Exception as e:
            logger.error(f"Failed to purge technical logs: {e}")
            await db.rollback()
            raise e

@shared_task(name="purge_old_technical_logs")
def purge_old_technical_logs_task():
    """
    Celery task to purge technical logs older than 60 days.
    """
    logger.info("Starting technical log purge task...")
    
    # Use setting if available, else default to 60
    retention_days = getattr(settings, "LOG_RETENTION_DAYS", 60)
    
    try:
        loop = asyncio.get_event_loop()
    except RuntimeError:
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)

    count = loop.run_until_complete(_purge_old_technical_logs_async(retention_days))
    
    return f"Purged {count} log entries."

# Helper to import 'and_' if needed
from sqlalchemy import and_
