"""
Analytics Aggregation Runner

Standalone script to run analytics aggregation jobs.
Can be executed via cron or manual trigger.
"""

import asyncio
import logging
import sys
import os

# Add project root to path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.db import get_session
from app.analytics.aggregation_jobs import run_all_aggregations

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
    handlers=[
        logging.StreamHandler(sys.stdout),
        logging.FileHandler("analytics_aggregation.log"),
    ],
)
logger = logging.getLogger("aggregation_runner")


async def main():
    """Execute all aggregation jobs"""
    logger.info("Manual aggregation trigger started.")

    # Get database session from core
    from app.core.db import AsyncSessionLocal as async_sessionmaker, engine

    async with async_sessionmaker() as session:
        try:
            print("Running all aggregations...")
            await run_all_aggregations(session)
            print("Successfully completed all aggregation jobs.")
            logger.info("Successfully completed all aggregation jobs.")
        except Exception as e:
            print(f"ERROR: {str(e)}")
            import traceback

            traceback.print_exc()
            logger.error(f"Failed to run aggregation jobs: {str(e)}", exc_info=True)
            sys.exit(1)
        finally:
            await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
