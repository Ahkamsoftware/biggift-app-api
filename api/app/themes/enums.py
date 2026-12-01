"""
Theme & Kit System Enums

Defines all enumeration types for theme and kit management.
"""

from enum import Enum


class ThemeStatus(str, Enum):
    """
    Theme lifecycle states.

    State transitions:
    DRAFT -> REVIEW -> PUBLISHED -> UNPUBLISHED -> ARCHIVED
    DRAFT -> ARCHIVED (discard)
    REVIEW -> DRAFT (request changes)
    PUBLISHED -> ARCHIVED (retire)
    """

    DRAFT = "DRAFT"  # Work in progress, creator only
    REVIEW = "REVIEW"  # Pending approval
    PUBLISHED = "PUBLISHED"  # Live in catalog
    UNPUBLISHED = "UNPUBLISHED"  # Temporarily hidden
    ARCHIVED = "ARCHIVED"  # Historical record


class ThemeType(str, Enum):
    """
    Theme ownership type.

    Determines who can create and manage the theme.
    """

    PLATFORM = "PLATFORM"  # Admin-created, visible to all
    VENDOR = "VENDOR"  # Vendor-specific, tenant-isolated
    CAMPAIGN = "CAMPAIGN"  # Time-bound marketing theme


class ThemeVisibility(str, Enum):
    """
    Theme visibility rules.

    Controls who can see the theme in catalog.
    """

    PUBLIC = "PUBLIC"  # All users
    VENDOR_ONLY = "VENDOR_ONLY"  # Only vendor employees
    CAMPAIGN_ONLY = "CAMPAIGN_ONLY"  # Only during campaign period


class ProductSelectionMode(str, Enum):
    """
    How products are selected for a theme.
    """

    MANUAL = "MANUAL"  # Explicit product IDs
    CATEGORY_BASED = "CATEGORY_BASED"  # All products in category
    HYBRID = "HYBRID"  # Category + manual additions/exclusions


class KitStatus(str, Enum):
    """
    Kit lifecycle status.

    Kits are created at order time and follow order lifecycle.
    """

    PENDING = "PENDING"  # Kit created, awaiting customization
    CUSTOMIZATION_PENDING = "CUSTOMIZATION_PENDING"  # Awaiting approvals
    CUSTOMIZATION_APPROVED = "CUSTOMIZATION_APPROVED"  # All products approved
    CUSTOMIZATION_REJECTED = "CUSTOMIZATION_REJECTED"  # At least one rejected
    READY_FOR_FULFILLMENT = "READY_FOR_FULFILLMENT"  # Ready to ship
    FULFILLED = "FULFILLED"  # Shipped/delivered
    CANCELLED = "CANCELLED"  # Order cancelled
