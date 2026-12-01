import logging
import csv
import io
import uuid
from datetime import datetime
from typing import List, Dict, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.orders.models import Order, BulkOrderFulfillmentBatch
from app.orders.enums import OrderStatus
from app.orders.services.fulfillment_service import OrderFulfillmentService

logger = logging.getLogger(__name__)

class BulkOrderService:
    def __init__(self, db: AsyncSession):
        self.db = db
        self.fulfillment_service = OrderFulfillmentService(db)

    async def initiate_bulk_tracking_update(
        self, 
        vendor_id: int, 
        user_id: int, 
        filename: str, 
        content: str
    ) -> BulkOrderFulfillmentBatch:
        """
        Initializes a bulk tracking update batch.
        Synchronous part of the process (runs in the request).
        """
        # Parse CSV to get total rows
        f = io.StringIO(content)
        reader = csv.DictReader(f)
        rows = list(reader)
        total_rows = len(rows)

        batch = BulkOrderFulfillmentBatch(
            batch_id=str(uuid.uuid4()),
            vendor_id=vendor_id,
            uploaded_by_id=user_id,
            filename=filename,
            total_rows=total_rows,
            status="processing"
        )
        self.db.add(batch)
        await self.db.commit()
        await self.db.refresh(batch)
        
        return batch

    async def run_bulk_tracking_update(self, batch_id: str, content: str):
        """
        Processes the bulk tracking update.
        Asynchronous part (runs in Celery).
        """
        result = await self.db.execute(
            select(BulkOrderFulfillmentBatch).where(BulkOrderFulfillmentBatch.batch_id == batch_id)
        )
        batch = result.scalar_one_or_none()
        if not batch:
            logger.error(f"Batch {batch_id} not found")
            return

        f = io.StringIO(content)
        reader = csv.DictReader(f)
        
        successful = 0
        failed = 0
        errors = []

        # Expected columns: order_number, courier_name, tracking_number
        for i, row in enumerate(reader):
            order_number = row.get("order_number")
            courier_name = row.get("courier_name")
            tracking_number = row.get("tracking_number")
            tracking_url = row.get("tracking_url")

            if not all([order_number, courier_name, tracking_number]):
                failed += 1
                errors.append({
                    "row": i + 2,
                    "error": "Missing required fields (order_number, courier_name, tracking_number)"
                })
                continue

            # Explicit type conversion for safety and linting
            order_number_str = str(order_number)
            courier_name_str = str(courier_name)
            tracking_number_str = str(tracking_number)
            tracking_url_str = str(tracking_url) if tracking_url else None

            try:
                # Find order
                order_result = await self.db.execute(
                    select(Order).where(
                        Order.order_number == order_number_str,
                        Order.vendor_id == batch.vendor_id
                    )
                )
                order = order_result.scalar_one_or_none()

                if not order:
                    failed += 1
                    errors.append({
                        "row": i + 2,
                        "order_number": order_number_str,
                        "error": "Order not found or does not belong to this vendor"
                    })
                    continue

                # Ship order using fulfillment service
                # Note: We use ship_order which handles transition to SHIPPED
                await self.fulfillment_service.ship_order(
                    order_id=order.id,
                    user_id=batch.uploaded_by_id,
                    courier_name=courier_name_str,
                    tracking_number=tracking_number_str,
                    tracking_url=tracking_url_str
                )
                successful += 1

            except Exception as e:
                failed += 1
                errors.append({
                    "row": i + 2,
                    "order_number": order_number,
                    "error": str(e)
                })
                logger.error(f"Error processing row {i+2}: {str(e)}")

        # Update batch status
        batch.successful_count = successful
        batch.failed_count = failed
        batch.status = "completed"
        batch.completed_at = datetime.utcnow()
        batch.error_details = {"errors": errors} if errors else None

        await self.db.commit()
        logger.info(f"Bulk tracking update completed for batch {batch_id}: {successful} successes, {failed} failures")
