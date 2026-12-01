import asyncio
import logging
import os
import sys

# Add project root to path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from datetime import datetime, date, timedelta
from sqlalchemy import select, func, and_
from app.core.db import AsyncSessionLocal
from app.analytics.aggregation_jobs import run_all_aggregations
from app.tasks.media_tasks import _cleanup_orphaned_media_async
from app.tasks.maintenance_tasks import _purge_old_technical_logs_async
from app.analytics.metrics_models import MetricsDaily
from app.notifications.models import NotificationLog

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

async def verify_everything():
    async with AsyncSessionLocal() as db:
        logger.info("--- Step 1: Verification of Metrics Aggregation ---")
        try:
            await run_all_aggregations(db)
            
            # Check if admin_pending_tasks was created
            result = await db.execute(
                select(MetricsDaily).where(
                    and_(
                        MetricsDaily.metric_type == "admin_pending_tasks",
                        MetricsDaily.metric_date == date.today()
                    )
                )
            )
            metric = result.scalars().first()
            if metric:
                logger.info(f"SUCCESS: Admin pending tasks metric created: {metric.metric_data}")
            else:
                logger.warning("FAILED: Admin pending tasks metric not found.")

            # Check if top_products_global was created
            result = await db.execute(
                select(MetricsDaily).where(
                    and_(
                        MetricsDaily.metric_type == "top_products_global",
                        MetricsDaily.metric_date == date.today()
                    )
                )
            )
            metric = result.scalars().first()
            if metric:
                logger.info(f"SUCCESS: Top products global metric created: {len(metric.metric_data.get('products', []))} products")
            else:
                logger.warning("FAILED: Top products global metric not found.")
        except Exception as e:
            logger.error(f"Error during metrics aggregation verification: {e}")

        logger.info("\n--- Step 2: Verification of Media Cleanup (Safe Run) ---")
        try:
            count = await _cleanup_orphaned_media_async()
            logger.info(f"Cleanup task processed {count} media assets.")
        except Exception as e:
            logger.error(f"Error during media cleanup verification: {e}")

        logger.info("\n--- Step 3: Verification of Log Purging ---")
        try:
            count = await _purge_old_technical_logs_async(days_old=60)
            logger.info(f"Purge task finished. Result: {count}")
        except Exception as e:
            logger.error(f"Error during log purge verification: {e}")

    logger.info("\nVerification script finished.")

if __name__ == "__main__":
    asyncio.run(verify_everything())
