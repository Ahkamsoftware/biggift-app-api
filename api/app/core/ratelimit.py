import time
import logging
from typing import Optional, Dict, List, Tuple
from fastapi import Request, HTTPException, status, Response

from app.core.redis import redis_manager

logger = logging.getLogger(__name__)


class RateLimiter:
    """
    Redis-backed rate limiter (sliding window).
    """

    async def is_rate_limited(
        self, key: str, limit: int, window_seconds: int
    ) -> Tuple[bool, int, int]:
        """
        Check if the key has exceeded the limit in the given window using Redis.
        Returns: (is_limited, current_count, time_until_reset)
        """
        client = redis_manager.client
        if not client:
            # Fallback or allow if Redis is down (graceful degradation)
            logger.error("Redis client not available for rate limiting")
            return False, 0, 0

        now = time.time()
        redis_key = f"rl:{key}"

        try:
            # Use a pipeline for atomicity and performance
            async with client.pipeline(transaction=True) as pipe:
                # 1. Remove expired requests (outside the window)
                pipe.zremrangebyscore(redis_key, 0, now - window_seconds)
                # 2. Add current request
                pipe.zadd(redis_key, {str(now): now})
                # 3. Count requests in window
                pipe.zcard(redis_key)
                # 4. Set key expiry for cleanup
                pipe.expire(redis_key, window_seconds)
                # 5. Get oldest request for reset time calculation
                pipe.zrange(redis_key, 0, 0, withscores=True)

                results = await pipe.execute()

            # results will be: [rem_count, add_count, card_count, expire_bool, range_list]
            count = results[2]

            # results[4] is a list of tuples (member, score)
            oldest_request_score = results[4][0][1] if results[4] else now
            time_until_reset = int((oldest_request_score + window_seconds) - now)
            if time_until_reset < 0:
                time_until_reset = 0

            if count > limit:
                return True, count, time_until_reset

            return False, count, 0

        except Exception as e:
            logger.error(f"Rate limiter Redis error: {e}")
            return False, 0, 0


rate_limiter = RateLimiter()


def rate_limit(limit: int, window: int):
    """
    FastAPI dependency for rate limiting with headers.
    """

    async def dependency(request: Request, response: Response):
        # Use client IP as key, or user_id if authenticated
        key = request.client.host if request.client else "unknown"
        # Optional: check request.state for user_id
        if hasattr(request.state, "user") and request.state.user:
            key = f"user:{request.state.user.id}"
        # Count each endpoint separately. Without this every rate-limited route shared
        # one counter per client, so browsing a few products (60/min routes) used up
        # the 5/min login budget, and any 3 requests in an hour blocked forgot-password.
        # The route template (e.g. /item/{slug}) keeps one bucket per endpoint, not per URL.
        route = request.scope.get("route")
        route_path = getattr(route, "path", None) or request.url.path
        key = f"{key}:{request.method}:{route_path}"

        is_limited, current_count, time_until_reset = (
            await rate_limiter.is_rate_limited(key, limit, window)
        )

        # Add rate limit headers
        response.headers["X-RateLimit-Limit"] = str(limit)
        response.headers["X-RateLimit-Remaining"] = str(max(0, limit - current_count))
        response.headers["X-RateLimit-Window"] = str(window)

        if time_until_reset > 0:
            response.headers["X-RateLimit-Reset"] = str(
                int(time.time()) + time_until_reset
            )

        if is_limited:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail=f"Rate limit exceeded. Limit: {limit} requests per {window} seconds. Try again in {time_until_reset} seconds.",
                headers={
                    "X-RateLimit-Limit": str(limit),
                    "X-RateLimit-Remaining": "0",
                    "X-RateLimit-Reset": str(int(time.time()) + time_until_reset),
                    "Retry-After": str(time_until_reset),
                },
            )

    return dependency
