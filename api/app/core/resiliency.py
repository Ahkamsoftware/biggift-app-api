"""
Resiliency Utilities

Provides decorators and classes for fault tolerance (retry, circuit breaker).
"""

import asyncio
import functools
import logging
from typing import Any, Callable, Type, Tuple, Optional

logger = logging.getLogger(__name__)


def retry(
    exceptions: Tuple[Type[Exception], ...] = (Exception,),
    tries: int = 3,
    delay: float = 1.0,
    backoff: float = 2.0,
):
    """
    Retry decorator with exponential backoff.
    """

    def decorator(func: Callable):
        @functools.wraps(func)
        async def wrapper(*args, **kwargs):
            mtries, mdelay = tries, delay
            while mtries > 1:
                try:
                    return await func(*args, **kwargs)
                except exceptions as e:
                    logger.warning(f"Retry: {str(e)}, retrying in {mdelay}s...")
                    await asyncio.sleep(mdelay)
                    mtries -= 1
                    mdelay *= backoff
            return await func(*args, **kwargs)

        return wrapper

    return decorator


class CircuitBreaker:
    """
    Simple circuit breaker implementation.
    """

    def __init__(self, failure_threshold: int = 5, recovery_timeout: float = 60.0):
        self.failure_threshold = failure_threshold
        self.recovery_timeout = recovery_timeout
        self.failures = 0
        self.last_failure_time = 0
        self.state = "CLOSED"

    def __call__(self, func: Callable):
        @functools.wraps(func)
        async def wrapper(*args, **kwargs):
            if self.state == "OPEN":
                if (
                    asyncio.get_event_loop().time() - self.last_failure_time
                    > self.recovery_timeout
                ):
                    self.state = "HALF_OPEN"
                else:
                    raise RuntimeWarning("Circuit breaker is OPEN")

            try:
                result = await func(*args, **kwargs)
                if self.state == "HALF_OPEN":
                    self.state = "CLOSED"
                    self.failures = 0
                return result
            except Exception as e:
                self.failures += 1
                self.last_failure_time = asyncio.get_event_loop().time()
                if self.failures >= self.failure_threshold:
                    self.state = "OPEN"
                raise e

        return wrapper
