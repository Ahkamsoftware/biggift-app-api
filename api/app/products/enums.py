from enum import Enum


class ProductVisibility(str, Enum):
    """Product visibility control for multi-tenant access."""
    PUBLIC = "PUBLIC"  # Visible to everyone (global catalog)
    VENDOR = "VENDOR"  # Visible only to specific vendors via vendor_curations


class ProductStatus(str, Enum):
    DRAFT = "DRAFT"
    PENDING_REVIEW = "PENDING_REVIEW"
    PUBLISHED = "PUBLISHED"
    UNPUBLISHED = "UNPUBLISHED"
    ARCHIVED = "ARCHIVED"
    DISCONTINUED = "DISCONTINUED"


class VisibilityType(str, Enum):
    PUBLIC = "PUBLIC"  # Everyone can see this product
    VENDOR_INTERNAL = "VENDOR_INTERNAL"  # DEPRECATED - No longer used
    ASSIGNED_ONLY = "ASSIGNED_ONLY"  # Only assigned corporate clients  
    PRIVATE = "PRIVATE"  # DEPRECATED - No longer used


class CustomizationType(str, Enum):
    NONE = "NONE"
    LOGO = "LOGO"
    TEXT = "TEXT"
    FULL = "FULL"


class StockReservationStatus(str, Enum):
    ACTIVE = "ACTIVE"
    CONFIRMED = "CONFIRMED"
    RELEASED = "RELEASED"
    EXPIRED = "EXPIRED"


class StockTransactionType(str, Enum):
    RESTOCK = "RESTOCK"
    SALE = "SALE"
    RETURN = "RETURN"
    ADJUSTMENT = "ADJUSTMENT"
    RESERVATION_LOCK = "RESERVATION_LOCK"
    RESERVATION_RELEASE = "RESERVATION_RELEASE"
    RESERVATION_EXPIRED = "RESERVATION_EXPIRED"
