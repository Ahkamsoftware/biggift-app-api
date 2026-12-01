"""
Transaction Management

Provides atomic transaction boundaries for use cases and route handlers.
Services should NEVER commit - only top-level handlers control transactions.
"""

from contextvars import ContextVar
from contextlib import asynccontextmanager
from typing import AsyncGenerator
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text
import logging

logger = logging.getLogger(__name__)

# Track nested transaction depth
_transaction_depth: ContextVar[int] = ContextVar("transaction_depth", default=0)


@asynccontextmanager
async def transactional(db: AsyncSession) -> AsyncGenerator[None, None]:
    """
    Atomic transaction context manager.

    Usage:
        async with transactional(db):
            await service1.do_something(db)
            await service2.do_something(db)
            # Automatic commit on success, rollback on exception

    Features:
    - Commits on success
    - Rolls back on any exception
    - Supports nested calls via savepoints
    - Thread-safe via ContextVar

    Example:
        @router.post("/checkout")
        async def checkout(db: AsyncSession = Depends(get_session)):
            async with transactional(db):
                await checkout_service.initiate_checkout(...)
                # Commit happens here automatically
    """
    depth = _transaction_depth.get()
    _transaction_depth.set(depth + 1)

    if depth == 0:
        # Outermost transaction - real BEGIN/COMMIT
        try:
            logger.debug("Beginning transaction")
            yield
            await db.commit()
            logger.debug("Transaction committed successfully")
        except Exception as e:
            logger.error(f"Transaction failed, rolling back: {e}")
            await db.rollback()
            raise
        finally:
            _transaction_depth.set(0)
    else:
        # Nested transaction - use SAVEPOINT
        savepoint_name = f"savepoint_{depth}"
        logger.debug(f"Creating savepoint: {savepoint_name}")
        await db.execute(text(f"SAVEPOINT {savepoint_name}"))
        try:
            yield
        except Exception as e:
            logger.error(f"Savepoint {savepoint_name} rolling back: {e}")
            await db.execute(text(f"ROLLBACK TO SAVEPOINT {savepoint_name}"))
            raise
        finally:
            _transaction_depth.set(depth)


def transactional_decorator(func):
    """
    Decorator version of transactional context manager.

    Usage:
        @router.post("/orders")
        @transactional_decorator
        async def create_order(db: AsyncSession = Depends(get_session)):
            return await order_service.create_order(...)
    """
    from functools import wraps

    @wraps(func)
    async def wrapper(*args, db: AsyncSession, **kwargs):
        async with transactional(db):
            return await func(*args, db=db, **kwargs)

    return wrapper
