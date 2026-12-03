import json
import os
import hashlib
from typing import Any, Optional, Callable
from functools import wraps
from redis.asyncio import Redis
from app.core.config import settings
import logging

logger = logging.getLogger(__name__)


class CacheService:
    def __init__(self):
        self.redis: Redis | None = None
        self._redis_available = False

    def initialize(self):
        """
        Initialize Redis client.
        """
        if not self.redis:
            try:
                # Try to get Redis URL from environment first, fallback to settings
                redis_url = os.getenv('CELERY_BROKER_URL') or os.getenv('REDIS_URL') or settings.BROKER_URL
                logger.info(f"Initializing Redis with URL: {redis_url}")
                self.redis = Redis.from_url(
                    redis_url,
                    encoding="utf-8",
                    decode_responses=True,
                    socket_connect_timeout=5,
                    socket_timeout=5,
                )
                self._redis_available = True
            except Exception as e:
                logger.error(f"Failed to initialize Redis: {e}")
                self._redis_available = False

    async def close(self):
        if self.redis:
            try:
                await self.redis.close()
            except Exception as e:
                logger.error(f"Error closing Redis connection: {e}")

    async def get(self, key: str) -> Any | None:
        if not self.redis or not self._redis_available:
            return None
        try:
            value = await self.redis.get(key)
            if value:
                try:
                    return json.loads(value)
                except json.JSONDecodeError:
                    return value
            return None
        except Exception as e:
            logger.warning(f"Redis GET error for key '{key}': {e}")
            return None

    async def set(self, key: str, value: Any, ttl: int = 300):
        if not self.redis or not self._redis_available:
            return
        try:
            if isinstance(value, (dict, list)):
                value = json.dumps(value, default=str)
            await self.redis.set(key, value, ex=ttl)
        except Exception as e:
            logger.warning(f"Redis SET error for key '{key}': {e}")

    async def delete(self, key: str):
        if not self.redis or not self._redis_available:
            return
        try:
            await self.redis.delete(key)
        except Exception as e:
            logger.warning(f"Redis DELETE error for key '{key}': {e}")

    async def clear_namespace(self, prefix: str):
        if not self.redis or not self._redis_available:
            return
        try:
            keys = await self.redis.keys(f"{prefix}*")
            if keys:
                await self.redis.delete(*keys)
        except Exception as e:
            logger.warning(f"Redis CLEAR_NAMESPACE error for prefix '{prefix}': {e}")

    async def increment(self, key: str, amount: int = 1) -> int:
        """Increment a counter key."""
        if not self.redis or not self._redis_available:
            return 0
        try:
            return await self.redis.incrby(key, amount)
        except Exception as e:
            logger.warning(f"Redis INCREMENT error for key '{key}': {e}")
            return 0

    async def get_stats(self) -> dict:
        """Get cache statistics (hits, misses, size)."""
        if not self.redis or not self._redis_available:
            return {
                "available": False,
                "hits": 0,
                "misses": 0,
                "keys": 0,
            }

        try:
            info = await self.redis.info("stats")
            keys = await self.redis.dbsize()

            return {
                "available": True,
                "hits": info.get("keyspace_hits", 0),
                "misses": info.get("keyspace_misses", 0),
                "keys": keys,
                "hit_rate": (
                    info.get("keyspace_hits", 0)
                    / (info.get("keyspace_hits", 0) + info.get("keyspace_misses", 0))
                    if (info.get("keyspace_hits", 0) + info.get("keyspace_misses", 0)) > 0
                    else 0.0
                ),
            }
        except Exception as e:
            logger.error(f"Failed to get cache stats: {e}")
            return {
                "available": False,
                "hits": 0,
                "misses": 0,
                "keys": 0,
            }


cache_service = CacheService()


# ============================================================================
# CACHING DECORATOR (P1.3)
# ============================================================================


def cached(namespace: str, ttl: int = 300, key_prefix: Optional[str] = None):
    """
    Decorator for caching async function results.
    
    Args:
        namespace: Cache namespace (e.g., "products", "orders")
        ttl: Time to live in seconds (default: 5 minutes)
        key_prefix: Optional custom prefix for cache key
    
    Usage:
        @cached(namespace="products", ttl=600)
        async def get_categories(db, include_inactive=False):
            # Function logic
            return categories
    
    Cache Key Pattern:
        {namespace}:{function_name}:{hash(args+kwargs)}
    
    Example:
        products:get_categories:a1b2c3d4
    """

    def decorator(func: Callable):
        @wraps(func)
        async def wrapper(*args, **kwargs):
            # Skip caching if Redis unavailable
            if not cache_service._redis_available:
                return await func(*args, **kwargs)

            # Generate cache key from function name and arguments
            func_name = func.__name__
            
            # Create stable hash from args (skip 'self' and 'db' session)
            cache_args = []
            for arg in args:
                # Skip database sessions and class instances
                if not (
                    hasattr(arg, "__class__")
                    and arg.__class__.__name__ in ["AsyncSession", "Session"]
                ):
                    cache_args.append(str(arg))

            # Include kwargs
            for k, v in sorted(kwargs.items()):
                if k not in ["db", "session"]:
                    cache_args.append(f"{k}={v}")

            # Hash the arguments for stable key
            args_hash = hashlib.md5(
                "|".join(cache_args).encode()
            ).hexdigest()[:12]

            # Build cache key
            if key_prefix:
                cache_key = f"{namespace}:{key_prefix}:{func_name}:{args_hash}"
            else:
                cache_key = f"{namespace}:{func_name}:{args_hash}"

            # Try cache first
            cached_result = await cache_service.get(cache_key)
            if cached_result is not None:
                logger.debug(f"Cache HIT: {cache_key}")
                return cached_result

            # Cache miss - execute function
            logger.debug(f"Cache MISS: {cache_key}")
            result = await func(*args, **kwargs)

            # Store in cache (serialize Pydantic/SQLAlchemy models)
            if result is not None:
                if hasattr(result, "model_dump"):
                    # Pydantic model
                    serialized = result.model_dump()
                elif hasattr(result, "__dict__") and hasattr(result, "__table__"):
                    # SQLAlchemy model
                    from sqlalchemy.inspection import inspect
                    serialized = {c.key: getattr(result, c.key) for c in inspect(result).mapper.column_attrs}
                elif isinstance(result, list):
                    # List of models
                    serialized = []
                    for item in result:
                        if hasattr(item, "model_dump"):
                            serialized.append(item.model_dump())
                        elif hasattr(item, "__dict__") and hasattr(item, "__table__"):
                            from sqlalchemy.inspection import inspect
                            serialized.append(
                                {c.key: getattr(item, c.key) for c in inspect(item).mapper.column_attrs}
                            )
                        else:
                            serialized.append(item)
                else:
                    # Already serializable
                    serialized = result

                await cache_service.set(cache_key, serialized, ttl=ttl)

            return result

        return wrapper

    return decorator


async def invalidate_cache(namespace: str, key_pattern: Optional[str] = None):
    """
    Invalidate cache by namespace or specific pattern.
    
    Args:
        namespace: Cache namespace to clear
        key_pattern: Optional specific pattern within namespace
    
    Examples:
        # Clear all product caches
        await invalidate_cache("products")
        
        # Clear specific product
        await invalidate_cache("products", key_pattern="item:*:123")
    """
    if key_pattern:
        await cache_service.clear_namespace(f"{namespace}:{key_pattern}")
    else:
        await cache_service.clear_namespace(f"{namespace}:")


cache_service = CacheService()