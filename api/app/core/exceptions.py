"""
Core Exceptions

Business rule and domain exceptions for BigWish platform.
"""

from typing import Optional


class BusinessRuleViolation(Exception):
    """
    Raised when a business rule is violated.

    Examples:
    - Invalid state transition
    - Insufficient wallet balance
    - Unauthorized operation
    """

    pass


class ValidationError(BusinessRuleViolation):
    """
    Raised when data validation fails.

    Args:
        message: Error message
        details: Optional dict with detailed validation errors
    """

    def __init__(self, message: str, details: Optional[dict] = None):
        super().__init__(message)
        self.message = message
        self.details = details or {}


class InsufficientBalance(BusinessRuleViolation):
    """Raised when wallet balance is insufficient for transaction."""

    pass


class InvalidStateTransition(BusinessRuleViolation):
    """Raised when an invalid order state transition is attempted."""

    pass


class TenantIsolationViolation(BusinessRuleViolation):
    """Raised when tenant isolation is violated."""

    pass


class CustomizationFrozenError(BusinessRuleViolation):
    """Raised when attempting to modify frozen customization data."""

    pass


class ResourceNotFoundError(BusinessRuleViolation):
    """Raised when a requested resource is not found in the domain layer."""

    pass


# ============================================================================
# Stock Management Exceptions
# ============================================================================


class StockError(BusinessRuleViolation):
    """Base exception for stock-related errors."""

    pass


class InsufficientStockError(StockError):
    """
    Raised when requested quantity exceeds available stock.

    Used in:
    - Stock reservation during checkout
    - Cart item addition (optional soft validation)
    - Admin stock operations
    """

    def __init__(self, variant_id: int, requested: int, available: int):
        self.variant_id = variant_id
        self.requested = requested
        self.available = available
        message = (
            f"Insufficient stock for variant {variant_id}. "
            f"Requested: {requested}, Available: {available}"
        )
        super().__init__(message)


class StockNotFoundError(StockError):
    """Raised when no stock record exists for a variant."""

    pass


class StockLockTimeoutError(StockError):
    """
    Raised when unable to acquire row-level lock on stock within timeout.

    Indicates high contention - user should retry.
    """

    pass


class StockDeadlockError(StockError):
    """
    Raised when a deadlock is detected during stock operations.

    Should trigger automatic retry with exponential backoff.
    """

    pass


class ReservationNotFoundError(StockError):
    """Raised when stock reservation does not exist."""

    pass


class ReservationExpiredError(StockError):
    """Raised when attempting to use an expired reservation."""

    pass
