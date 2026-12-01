"""
Customization System Enums

Defines all enumeration types for the customization system.
These enums enforce business rules and legal requirements.
"""

from enum import Enum


class ContentType(str, Enum):
    """
    Type of content that can be placed in a branding area.

    Determines validation rules and pricing.
    """

    LOGO = "LOGO"  # Image/vector logo
    TEXT = "TEXT"  # Text-based customization
    BOTH = "BOTH"  # Both logo and text allowed
    NONE = "NONE"  # No customization allowed (reserved area)


class PriceImpactType(str, Enum):
    """
    How branding area affects order price.

    Used for server-side price calculation.
    """

    FIXED = "FIXED"  # Fixed amount (e.g., +$5.00)
    PERCENTAGE = "PERCENTAGE"  # Percentage of base price (e.g., +10%)
    FREE = "FREE"  # No additional cost
    TIERED = "TIERED"  # Different prices for different content types


class CustomizationStatus(str, Enum):
    """
    Customization lifecycle states.

    CRITICAL: Once APPROVED, customization is IMMUTABLE.
    """

    # Pre-submission states
    DRAFT = "DRAFT"  # Customer is editing

    # Submission states
    SUBMITTED = "SUBMITTED"  # Submitted for approval, proof generation in progress
    PROOF_GENERATION_FAILED = "PROOF_GENERATION_FAILED"  # Proof generation failed

    # Approval workflow states
    PENDING_APPROVAL = "PENDING_APPROVAL"  # Proof generated, awaiting admin approval
    APPROVED = "APPROVED"  # Approved by admin/vendor (IMMUTABLE)
    REJECTED = "REJECTED"  # Rejected by admin/vendor

    # Post-payment states
    FROZEN = "FROZEN"  # Payment captured, customization locked forever


class ProofStatus(str, Enum):
    """
    Visual proof generation and validation status.
    """

    PENDING = "PENDING"  # Proof generation queued
    GENERATING = "GENERATING"  # Proof being generated
    GENERATED = "GENERATED"  # Proof successfully generated
    FAILED = "FAILED"  # Proof generation failed
    VERIFIED = "VERIFIED"  # Proof hash verified (tamper check)


class ApprovalDecision(str, Enum):
    """
    Admin/Vendor approval decision.
    """

    APPROVED = "APPROVED"  # Customization approved
    REJECTED = "REJECTED"  # Customization rejected


class RejectionReason(str, Enum):
    """
    Predefined rejection reasons for audit trail.

    Helps customers understand what to fix.
    """

    LOGO_RESOLUTION_TOO_LOW = "LOGO_RESOLUTION_TOO_LOW"
    LOGO_SIZE_INCORRECT = "LOGO_SIZE_INCORRECT"
    INAPPROPRIATE_CONTENT = "INAPPROPRIATE_CONTENT"
    TEXT_TOO_LONG = "TEXT_TOO_LONG"
    TEXT_CONTAINS_PROFANITY = "TEXT_CONTAINS_PROFANITY"
    COLORS_NOT_SUPPORTED = "COLORS_NOT_SUPPORTED"
    PLACEMENT_INCORRECT = "PLACEMENT_INCORRECT"
    FILE_CORRUPTED = "FILE_CORRUPTED"
    DOES_NOT_MEET_BRAND_GUIDELINES = "DOES_NOT_MEET_BRAND_GUIDELINES"
    PRODUCTION_NOT_FEASIBLE = "PRODUCTION_NOT_FEASIBLE"
    OTHER = "OTHER"  # Custom reason in notes


class FileFormat(str, Enum):
    """
    Allowed file formats for logo uploads.
    """

    PNG = "PNG"
    JPG = "JPG"
    JPEG = "JPEG"
    SVG = "SVG"
    PDF = "PDF"
