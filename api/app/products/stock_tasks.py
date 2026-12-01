"""
Celery Background Tasks for Stock Management

Handles expired stock reservation cleanup to prevent inventory locks.
"""

from celery import shared_task
from datetime import datetime
from sqlalchemy import select
import logging
import asyncio

from app.core.db import AsyncSessionLocal
from app.products.models import StockReservation, StockReservationStatus
from app.products.stock_service import StockService

logger = logging.getLogger(__name__)


@shared_task(name="cleanup_expired_reservations")
def cleanup_expired_reservations_sync():
    """
    Celery task wrapper (sync) that calls async cleanup function.

    Runs every 5 minutes to release expired stock reservations.
    """
    loop = asyncio.get_event_loop()
    result = loop.run_until_complete(_cleanup_expired_reservations_async())
    return result


async def _cleanup_expired_reservations_async():
    """
    Find and release expired stock reservations.

    A reservation expires if:
    - Status = ACTIVE
    - expires_at < now()
    - Payment not completed within timeout

    Returns:
        Number of reservations released
    """
    async with AsyncSessionLocal() as db:
        try:
            # Find expired reservations
            stmt = select(StockReservation).where(
                StockReservation.status == StockReservationStatus.ACTIVE,
                StockReservation.expires_at < datetime.utcnow(),
            )
            result = await db.execute(stmt)
            expired = result.scalars().all()

            if not expired:
                logger.debug("No expired reservations to clean up")
                return 0

            logger.info(f"Found {len(expired)} expired reservations")

            # Release each reservation
            stock_service = StockService(db)
            released_count = 0

            for reservation in expired:
                try:
                    success = await stock_service.release_reservation(
                        reservation_id=reservation.id,
                        reason="Reservation expired - payment not completed within timeout",
                    )

                    if success:
                        released_count += 1
                        logger.info(
                            f"Released expired reservation: id={reservation.id}, "
                            f"variant_id={reservation.variant_id}, "
                            f"quantity={reservation.quantity}"
                        )
                    else:
                        logger.warning(
                            f"Failed to release reservation {reservation.id} - "
                            f"may already be released"
                        )

                except Exception as e:
                    logger.error(
                        f"Error releasing reservation {reservation.id}: {e}",
                        exc_info=True,
                    )

            # Commit all releases
            await db.commit()

            logger.info(
                f"Cleanup complete: released {released_count}/{len(expired)} "
                f"expired reservations"
            )

            return released_count

        except Exception as e:
            logger.error(f"Reservation cleanup failed: {e}", exc_info=True)
            await db.rollback()
            return 0


# ============================================================================
# Celery Beat Schedule Configuration
# ============================================================================
#
# Add to celeryconfig.py or celery app configuration:
#
# from celery.schedules import crontab
#
# beat_schedule = {
#     "cleanup-expired-reservations": {
#         "task": "cleanup_expired_reservations",
#         "schedule": crontab(minute="*/5"),  # Every 5 minutes
#     },
# }
#
# ============================================================================
