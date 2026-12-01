from celery import shared_task
import asyncio
from app.users.bulk_service import BulkEmployeeService
from app.core.db import AsyncSessionLocal
from sqlalchemy.ext.asyncio import AsyncSession
import logging

logger = logging.getLogger(__name__)

@shared_task(name="process_bulk_upload_task")
def process_bulk_upload_task(
    batch_id: str,
    content: str,
    vendor_id: int,
    vendor_name: str,
    uploaded_by_user_id: int,
    send_test_mail: bool = False,
    test_recipient_email: str | None = None,
):
    """
    Celery task to process bulk employee uploads in the background.
    """
    async def _run():
        async with AsyncSessionLocal() as db:
            try:
                logger.info(f"Starting background bulk upload task for batch {batch_id}")
                await BulkEmployeeService.run_bulk_upload(
                    db=db,
                    batch_id=batch_id,
                    content=content,
                    vendor_id=vendor_id,
                    vendor_name=vendor_name,
                    uploaded_by_user_id=uploaded_by_user_id,
                    send_test_mail=send_test_mail,
                    test_recipient_email=test_recipient_email
                )
            except Exception as e:
                logger.error(f"CRITICAL: Failed bulk upload task {batch_id}: {e}")
                # We could update status to 'failed' here if run_bulk_upload didn't catch it
                pass

    import asyncio
    try:
        loop = asyncio.get_event_loop()
    except RuntimeError:
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        
    loop.run_until_complete(_run())
