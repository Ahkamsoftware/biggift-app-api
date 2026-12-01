import logging
import asyncio
from app.core.celery_app import celery_app
from app.core.db import get_session
from app.orders.services.bulk_service import BulkOrderService

logger = logging.getLogger(__name__)

@celery_app.task(name="app.tasks.order_tasks.process_bulk_tracking_task")
def process_bulk_tracking_task(batch_id: str, content: str):
    """
    Background task to process a bulk tracking update batch.
    """
    loop = asyncio.get_event_loop()
    return loop.run_until_complete(_run_bulk_update_internal(batch_id, content))

async def _run_bulk_update_internal(batch_id: str, content: str):
    async for db in get_session():
        bulk_service = BulkOrderService(db)
        await bulk_service.run_bulk_tracking_update(batch_id=batch_id, content=content)
        break
