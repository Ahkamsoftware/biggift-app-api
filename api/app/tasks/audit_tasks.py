import json
import logging
import os
from datetime import datetime, timedelta
from celery import shared_task
import asyncio

from sqlalchemy import select, delete
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.db import AsyncSessionLocal
from app.audit.models import AuditLog
from app.audit.schemas import AuditLogResponse

logger = logging.getLogger(__name__)

ARCHIVE_DIR = os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "audit", "archives"
)


async def _archive_audit_logs_async(days_old: int = 90):
    """
    Async implementation of the archival process.
    """
    cutoff_date = datetime.utcnow() - timedelta(days=days_old)

    # Ensure archive directory exists
    os.makedirs(ARCHIVE_DIR, exist_ok=True)

    async with AsyncSessionLocal() as db:
        try:
            # 1. Fetch old logs
            query = (
                select(AuditLog).where(AuditLog.created_at < cutoff_date).limit(5000)
            )
            result = await db.execute(query)
            old_logs = result.scalars().all()

            if not old_logs:
                logger.info("No audit logs need archiving.")
                return 0

            # 2. Serialize logs
            log_dicts = []
            for log in old_logs:
                # Convert to Pydantic model then dict for easy serialization
                log_pydantic = AuditLogResponse.model_validate(log)
                log_dicts.append(log_pydantic.model_dump(mode="json"))

            # 3. Write to archive file
            timestamp_str = datetime.utcnow().strftime("%Y%m%d_%H%M%S")
            filename = f"audit_archive_{timestamp_str}.json"
            filepath = os.path.join(ARCHIVE_DIR, filename)

            with open(filepath, "w", encoding="utf-8") as f:
                json.dump(log_dicts, f, indent=2)

            # 4. Delete archived logs from database
            log_ids = [log.id for log in old_logs]
            delete_query = delete(AuditLog).where(AuditLog.id.in_(log_ids))
            await db.execute(delete_query)
            await db.commit()

            logger.info(
                f"Successfully archived and deleted {len(log_ids)} audit logs to {filename}"
            )
            return len(log_ids)

        except Exception as e:
            logger.error(f"Failed to archive audit logs: {e}")
            await db.rollback()
            raise e


@shared_task(name="archive_old_audit_logs")
def archive_old_audit_logs_task():
    """
    Celery task to archive audit logs older than 90 days.
    """
    logger.info("Starting audit log archival task...")

    # Run the async code synchronously in the worker context
    try:
        loop = asyncio.get_event_loop()
    except RuntimeError:
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)

    count = loop.run_until_complete(_archive_audit_logs_async())

    return f"Archived {count} logs."
