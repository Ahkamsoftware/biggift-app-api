"""
Dispute System Enums

Defines all enumeration types for the dispute management system.
"""

from enum import Enum


class DisputeCategory(str, Enum):
    """
    Strictly defined categories for disputes.
    """

    DELIVERY_ISSUE = "DELIVERY_ISSUE"  # Not delivered, delayed significantly
    PRODUCT_DAMAGE = "PRODUCT_DAMAGE"  # Physical damage to product/packaging
    WRONG_ITEM = "WRONG_ITEM"  # Incorrect product or size received
    CUSTOMIZATION_ERROR = "CUSTOMIZATION_ERROR"  # Mismatch with approved proof
    QUALITY_DEFECT = "QUALITY_DEFECT"  # Functional defect (zipper, electronics)
    PAYMENT_ISSUE = "PAYMENT_ISSUE"  # Charged but order failed (system error)


class DisputeStatus(str, Enum):
    """
    Lifecycle states for a dispute.
    """

    OPEN = "OPEN"  # Raised by user, pending triage
    UNDER_REVIEW = "UNDER_REVIEW"  # Agent investigating
    AWAITING_USER_RESPONSE = "AWAITING_USER_RESPONSE"  # Agent requested more info
    RESOLVED = "RESOLVED"  # Dispute concluded with action
    REJECTED = "REJECTED"  # Dispute invalid
    ESCALATED = "ESCALATED"  # Admin/Manager attention required


class DisputeResolution(str, Enum):
    """
    Final outcome of a resolved dispute.
    """

    REFUND = "REFUND"  # Monetary refund initiated
    REPLACEMENT = "REPLACEMENT"  # Replacement order created
    PARTIAL_REFUND = "PARTIAL_REFUND"  # Partial amount refunded
    REJECTED = "REJECTED"  # No action taken
