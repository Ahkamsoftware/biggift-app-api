import asyncio
import logging
import sys

# Ensure app is in path if running as script
from pathlib import Path

sys.path.append(str(Path(__file__).parent.parent.parent))

from sqlalchemy import select
from app.core.db import AsyncSessionLocal
from app.notifications.models import Event
from app.notifications.enums import EventStatus
from app.notifications.processor import NotificationProcessor
from app.notifications.email_provider import ConsoleMockEmailProvider

# Setup Logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("NotificationWorker")


async def run_worker():
    """
    Continuous loop to fetch and process pending events.
    """
    logger.info("Starting Notification Worker...")

    # Initialize Dependencies
    email_provider = ConsoleMockEmailProvider()
    processor = NotificationProcessor(email_provider)

    while True:
        async with AsyncSessionLocal() as session:
            try:
                # 1. Fetch pending events
                # Using skip_locked=True to prevent multiple workers from grabbing the same event
                stmt = (
                    select(Event)
                    .where(Event.status == EventStatus.PENDING)
                    .order_by(Event.created_at.asc())  # oldest first
                    .limit(10)
                    .with_for_update(skip_locked=True)
                )

                result = await session.execute(stmt)
                events = result.scalars().all()

                if not events:
                    # No work, sleep and continue
                    pass
                else:
                    logger.info(f"Found {len(events)} pending events.")
                    for event in events:
                        await processor.process_event(session, event)

                    await session.commit()

            except Exception as e:
                logger.error(f"Worker Loop Error: {e}")
                await session.rollback()

        # Sleep to prevent tight loop CPU usage
        await asyncio.sleep(2.0)


if __name__ == "__main__":
    try:
        asyncio.run(run_worker())
    except KeyboardInterrupt:
        logger.info("Worker stopped by user.")
