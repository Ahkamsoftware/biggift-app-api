import logging
from datetime import datetime
from sqlalchemy import select

from app.core.celery_app import celery_app
from app.core.db import AsyncSessionLocal
from app.notifications.models import NotificationLog
from app.notifications.enums import NotificationType, NotificationStatus
from app.core.email import email_service, EmailRequest

logger = logging.getLogger(__name__)


async def process_notification_logic(log_id: int):
    """
    Core async logic for processing a notification.
    Separated from the Celery task wrapper to allow direct calls from other async contexts.
    """
    async with AsyncSessionLocal() as db:
        stmt = select(NotificationLog).where(NotificationLog.id == log_id)
        result = await db.execute(stmt)
        log = result.scalar_one_or_none()

        if not log:
            logger.error(f"NotificationLog {log_id} not found")
            return False

        try:
            success = False
            if log.type == NotificationType.EMAIL:
                # Send Email
                email_req = EmailRequest(
                    to=log.recipient,
                    subject=log.subject or "Notification",
                    html_body=log.content or "",
                    tags={"type": "notification"},
                )
                success_response = await email_service.send_email(email_req)
                success = success_response.status.value == "sent"

            if success:
                log.status = NotificationStatus.SENT
                log.sent_at = datetime.utcnow()
            else:
                log.status = NotificationStatus.FAILED
                log.error_message = "Provider returned failure"

            db.add(log)
            await db.commit()
            return success

        except Exception as e:
            logger.exception(f"Failed to process notification {log_id}")
            log.status = NotificationStatus.FAILED
            log.error_message = str(e)
            db.add(log)
            await db.commit()
            return False


@celery_app.task(name="app.tasks.notification_tasks.process_notification_task")
def process_notification_task(log_id: int):
    """
    Celery task wrapper for processing a notification.
    Handles the async loop setup for the sync Celery worker environment.
    """
    import asyncio
    from app.core.db import engine

    async def _wrap():
        try:
            return await process_notification_logic(log_id)
        finally:
            await engine.dispose()

    try:
        loop = asyncio.get_event_loop()
    except RuntimeError:
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        
    if loop.is_closed():
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        
    return loop.run_until_complete(_wrap())
