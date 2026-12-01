from typing import Optional, Dict
from fastapi import Header, HTTPException, status
import time


def get_idempotency_key(x_idempotency_key: Optional[str] = Header(None)) -> str:
    """Dependency to extract and validate X-Idempotency-Key."""
    if not x_idempotency_key:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="X-Idempotency-Key header is required for this operation",
        )
    return x_idempotency_key


class IdempotencyManager:
    """
    Manager to track and verify idempotency keys.
    Switched to in-memory storage after removing Redis.
    """

    def __init__(self):
        self._keys: Dict[str, float] = {}

    def is_processed(self, key: str) -> bool:
        """Check if key has already been processed (In-memory check)."""
        if key in self._keys:
            # Check for expiry (manual cleanup needed in production)
            return True
        return False

    def mark_as_processed(self, key: str, ttl: int = 86400):
        """Mark key as processed in-memory."""
        self._keys[key] = time.time() + ttl


idempotency_manager = IdempotencyManager()
