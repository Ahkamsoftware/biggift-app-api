"""
Redis Connection Management

Centralized Redis client initialization and configuration.
Separated from cache.py to allow for direct Redis operations
beyond caching (pub/sub, rate limiting, distributed locks).
"""

import logging
from typing import Optional, Any, cast
from redis.asyncio import Redis
from app.core.config import settings

logger = logging.getLogger(__name__)


class RedisManager:
    """
    Manages Redis connection lifecycle.
    Provides both high-level cache operations and low-level Redis client access.
    """

    def __init__(self):
        self._redis: Optional[Redis] = None
        self._available = False

    def initialize(self) -> None:
        """
        Initialize Redis connection pool.
        Called during application startup (lifespan).
        """
        if self._redis is not None:
            logger.warning("Redis already initialized")
            return

        try:
            redis_url = settings.BROKER_URL  # Reusing Celery Redis for consistency
            logger.info(f"Initializing Redis connection: {redis_url}")

            self._redis = Redis.from_url(
                redis_url,
                encoding="utf-8",
                decode_responses=True,
                socket_connect_timeout=5,
                socket_timeout=5,
                max_connections=20,  # Connection pool size
                socket_keepalive=True,
            )

            self._available = True
            logger.info("✅ Redis initialized successfully")

        except Exception as e:
            logger.error(f"❌ Failed to initialize Redis: {e}")
            self._available = False

    async def close(self) -> None:
        """Close Redis connection pool."""
        if self._redis:
            try:
                await self._redis.close()
                logger.info("✅ Redis connection closed")
            except Exception as e:
                logger.error(f"❌ Error closing Redis: {e}")
            finally:
                self._redis = None
                self._available = False

    @property
    def client(self) -> Optional[Redis]:
        """Get raw Redis client for advanced operations."""
        return self._redis if self._available else None

    @property
    def is_available(self) -> bool:
        """Check if Redis is available."""
        return self._available

    async def ping(self) -> bool:
        """Health check - ping Redis server."""
        if not self._available or not self._redis:
            return False
        try:
            return await cast(Any, self._redis.ping())
        except Exception as e:
            logger.error(f"Redis ping failed: {e}")
            return False


# Global Redis manager instance
redis_manager = RedisManager()
