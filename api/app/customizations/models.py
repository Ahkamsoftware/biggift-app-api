"""
Customization System Models

Core database models for product customization, visual proofs, and approval workflows.
Implements strict immutability after approval and comprehensive audit trails.

CRITICAL PRINCIPLES:
1. Customization belongs to ORDER, not PRODUCT
2. Visual proof is LEGALLY BINDING
3. Customization is IMMUTABLE after approval
4. Price is calculated SERVER-SIDE only
5. No customization changes after payment capture
6. Approval must be EXPLICIT and AUDITABLE
"""

from datetime import datetime
from decimal import Decimal
from typing import Optional
from sqlalchemy import (
    Integer,
    String,
    Boolean,
    DateTime,
    Numeric,
    Text,
    ForeignKey,
    Enum as SAEnum,
    JSON,
    Index,
    LargeBinary,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func
from app.core.db import Base
from app.customizations.enums import (
    ContentType,
    PriceImpactType,
    CustomizationStatus,
    ProofStatus,
    ApprovalDecision,
    RejectionReason,
    FileFormat,
)


class BrandingArea(Base):
    """
    Product-defined customization capability.

    Defines WHERE and HOW a product can be customized.
    Branding areas are product attributes, NOT order attributes.

    Examples:
    - T-Shirt: chest, back, left_sleeve, right_sleeve
    - Mug: front, back, handle (handle might be NONE)
    - Cap: front_panel, side_panel, back_panel

    IMMUTABILITY: Branding areas should be versioned if changed.
    Changing a branding area affects pricing and production.
    """

    __tablename__ = "branding_areas"

    # Primary identity
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # Product relationship
    product_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("products.id"), nullable=False, index=True
    )

    # Area definition
    area_identifier: Mapped[str] = mapped_column(
        String(100), nullable=False
    )  # e.g., "chest", "back", "left_sleeve"
    area_display_name: Mapped[str] = mapped_column(
        String(255), nullable=False
    )  # e.g., "Chest Logo", "Back Print"
    area_description: Mapped[Optional[str]] = mapped_column(
        Text, nullable=True
    )  # Customer-facing description

    # Content restrictions
    allowed_content_type: Mapped[ContentType] = mapped_column(
        SAEnum(ContentType, name="brandingcontenttype"), nullable=False
    )

    # Pricing rules (SERVER-SIDE ONLY)
    price_impact_type: Mapped[PriceImpactType] = mapped_column(
        SAEnum(PriceImpactType, name="brandingpriceimpacttype"), nullable=False
    )
    price_impact_value: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False, default=0
    )  # Amount for FIXED, percentage for PERCENTAGE

    # Physical constraints
    max_width_cm: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(6, 2), nullable=True
    )
    max_height_cm: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(6, 2), nullable=True
    )

    # Visual reference (template for proofs)
    reference_image_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("product_images.id"), nullable=True
    )

    # Positioning (pixels on reference image)
    x_coordinate: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    y_coordinate: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    width: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    height: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    # File requirements
    allowed_file_formats: Mapped[list] = mapped_column(
        JSON, nullable=False, default=list
    )  # e.g., ["PNG", "SVG", "JPG"]
    max_file_size_mb: Mapped[int] = mapped_column(Integer, nullable=False, default=5)
    min_resolution_dpi: Mapped[int] = mapped_column(
        Integer, nullable=False, default=300
    )

    # Text constraints (if text allowed)
    max_text_length: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    allowed_fonts: Mapped[Optional[list]] = mapped_column(
        JSON, nullable=True
    )  # e.g., ["Arial", "Helvetica"]

    # Placement rules
    placement_rules: Mapped[Optional[dict]] = mapped_column(
        JSON, nullable=True
    )  # e.g., {"alignment": "center", "rotation_allowed": false}

    # Status
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

    # Versioning (for price/rule changes)
    version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now()
    )

    # Relationships
    product = relationship("Product", back_populates="branding_areas")

    __table_args__ = (
        Index("ix_branding_areas_product_active", "product_id", "is_active"),
        Index("ix_branding_areas_product_identifier", "product_id", "area_identifier"),
    )

    def __repr__(self) -> str:
        return f"<BrandingArea id={self.id} product_id={self.product_id} area={self.area_identifier}>"


class Customization(Base):
    """
    Order-specific customization data.

    CRITICAL: Customization belongs to ORDER, not PRODUCT.
    Each order has its own customization, even if design is identical.

    IMMUTABILITY RULES:
    - DRAFT: Editable by customer
    - SUBMITTED: Immutable, proof generation in progress
    - PENDING_APPROVAL: Immutable, awaiting admin decision
    - APPROVED: PERMANENTLY IMMUTABLE
    - FROZEN: PERMANENTLY IMMUTABLE (after payment capture)

    LEGAL SIGNIFICANCE:
    - Approved customization = binding contract
    - Customer paid for THIS specific design
    - Production MUST use THIS exact data
    """

    __tablename__ = "customizations"

    # Primary identity
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # Order relationship (IMMUTABLE)
    order_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("orders.id"), nullable=False, index=True
    )
    order_item_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("order_items.id"), nullable=False, index=True
    )

    # Branding area (IMMUTABLE after submission)
    branding_area_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("branding_areas.id"), nullable=False, index=True
    )
    branding_area_version: Mapped[int] = mapped_column(
        Integer, nullable=False
    )  # Snapshot of branding area version at submission

    # Customization content
    content_type: Mapped[ContentType] = mapped_column(
        SAEnum(ContentType), nullable=False
    )

    # Logo data (if LOGO or BOTH)
    logo_file_path: Mapped[Optional[str]] = mapped_column(
        String(500), nullable=True
    )  # S3/storage path
    logo_file_name: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    logo_file_size_bytes: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    logo_file_format: Mapped[Optional[FileFormat]] = mapped_column(
        SAEnum(FileFormat), nullable=True
    )
    logo_file_hash: Mapped[Optional[str]] = mapped_column(
        String(64), nullable=True
    )  # SHA-256 hash for tamper detection

    # Text data (if TEXT or BOTH)
    text_content: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    text_font: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    text_color: Mapped[Optional[str]] = mapped_column(
        String(50), nullable=True
    )  # e.g., "#FF0000" or "red"

    # Placement data
    placement_data: Mapped[Optional[dict]] = mapped_column(
        JSON, nullable=True
    )  # e.g., {"x": 50, "y": 50, "rotation": 0, "scale": 1.0}

    # Pricing (SERVER-CALCULATED, IMMUTABLE after submission)
    calculated_price: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False, default=0
    )
    price_calculation_metadata: Mapped[Optional[dict]] = mapped_column(
        JSON, nullable=True
    )  # Audit trail: how price was calculated

    # State machine
    status: Mapped[CustomizationStatus] = mapped_column(
        SAEnum(CustomizationStatus),
        nullable=False,
        default=CustomizationStatus.DRAFT,
        index=True,
    )

    # Version tracking (for rejection cycles)
    version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    parent_customization_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("customizations.id"), nullable=True
    )  # Links to previous version if rejected

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    submitted_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime, nullable=True
    )  # When customer submitted for approval
    frozen_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime, nullable=True
    )  # When payment was captured (PERMANENT FREEZE)

    # Metadata
    extra_data: Mapped[Optional[dict]] = mapped_column(
        JSON, nullable=True
    )  # Additional data (customer notes, etc.)

    # Relationships
    # order = relationship("Order")
    # order_item = relationship("OrderItem")
    # branding_area = relationship("BrandingArea")
    # visual_proofs = relationship("VisualProof", back_populates="customization")
    # approvals = relationship("CustomizationApproval", back_populates="customization")

    __table_args__ = (
        Index("ix_customizations_order_status", "order_id", "status"),
        Index("ix_customizations_order_item", "order_item_id"),
    )

    def __repr__(self) -> str:
        return f"<Customization id={self.id} order_id={self.order_id} status={self.status} v{self.version}>"


class VisualProof(Base):
    """
    Server-generated visual proof of customization.

    CRITICAL: Visual proof is LEGALLY BINDING.
    - Customer approves based on THIS proof
    - Production manufactures based on THIS proof
    - Disputes are resolved using THIS proof

    IMMUTABILITY:
    - Once generated, proof CANNOT be edited
    - Once approved, proof CANNOT be replaced
    - Proof must be stored FOREVER

    SECURITY:
    - Proof MUST be generated server-side
    - Proof MUST match customization data exactly
    - Proof MUST be hashed for tamper detection
    - Frontend-generated proofs are FORBIDDEN
    """

    __tablename__ = "visual_proofs"

    # Primary identity
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # Customization relationship
    customization_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("customizations.id"), nullable=False, index=True
    )
    customization_version: Mapped[int] = mapped_column(
        Integer, nullable=False
    )  # Snapshot of customization version

    # Proof file
    proof_file_path: Mapped[str] = mapped_column(
        String(500), nullable=False
    )  # S3/storage path
    proof_file_name: Mapped[str] = mapped_column(String(255), nullable=False)
    proof_file_format: Mapped[str] = mapped_column(
        String(10), nullable=False, default="PNG"
    )  # PNG, PDF
    proof_file_size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)

    # Tamper detection
    proof_hash: Mapped[str] = mapped_column(
        String(64), nullable=False, unique=True, index=True
    )  # SHA-256 hash

    # Generation metadata
    generation_engine: Mapped[str] = mapped_column(
        String(100), nullable=False
    )  # e.g., "pillow_v1.0", "imagemagick_v2.3"
    generation_parameters: Mapped[Optional[dict]] = mapped_column(
        JSON, nullable=True
    )  # Rendering parameters used

    # Status
    status: Mapped[ProofStatus] = mapped_column(
        SAEnum(ProofStatus), nullable=False, default=ProofStatus.PENDING
    )

    # Failure handling
    generation_error: Mapped[Optional[str]] = mapped_column(
        Text, nullable=True
    )  # Error message if generation failed

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    generated_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    verified_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime, nullable=True
    )  # When hash was last verified

    # Relationships
    # customization = relationship("Customization", back_populates="visual_proofs")

    __table_args__ = (
        Index(
            "ix_visual_proofs_customization_version",
            "customization_id",
            "customization_version",
        ),
    )

    def __repr__(self) -> str:
        return f"<VisualProof id={self.id} customization_id={self.customization_id} status={self.status}>"


class CustomizationApproval(Base):
    """
    Approval/rejection audit trail.

    LEGAL SIGNIFICANCE:
    - Approval = binding commitment to produce
    - Records WHO approved WHAT and WHEN
    - Evidence in disputes
    - IMMUTABLE once created

    AUTHORIZATION:
    - Only ADMIN or VENDOR_ADMIN can approve
    - Customer CANNOT approve their own customization
    - System CANNOT auto-approve

    NON-REPUDIATION:
    - Stores approver identity
    - Stores IP address
    - Stores user agent
    - Stores timestamp
    """

    __tablename__ = "customization_approvals"

    # Primary identity
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # Customization relationship
    customization_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("customizations.id"), nullable=False, index=True
    )
    customization_version: Mapped[int] = mapped_column(Integer, nullable=False)

    # Visual proof relationship (CRITICAL: approval is for specific proof)
    visual_proof_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("visual_proofs.id"), nullable=False, index=True
    )
    proof_hash_at_approval: Mapped[str] = mapped_column(
        String(64), nullable=False
    )  # Snapshot of proof hash (tamper detection)

    # Decision
    decision: Mapped[ApprovalDecision] = mapped_column(
        SAEnum(ApprovalDecision), nullable=False
    )

    # Rejection details (if rejected)
    rejection_reason: Mapped[Optional[RejectionReason]] = mapped_column(
        SAEnum(RejectionReason), nullable=True
    )
    rejection_notes: Mapped[Optional[str]] = mapped_column(
        Text, nullable=True
    )  # Custom explanation

    # Approver information (NON-REPUDIATION)
    approved_by_user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=False, index=True
    )
    approver_role: Mapped[str] = mapped_column(
        String(50), nullable=False
    )  # e.g., "ADMIN", "VENDOR_ADMIN"
    approver_ip_address: Mapped[str] = mapped_column(
        String(45), nullable=False
    )  # IPv4 or IPv6
    approver_user_agent: Mapped[str] = mapped_column(Text, nullable=False)

    # Approval notes
    approval_notes: Mapped[Optional[str]] = mapped_column(
        Text, nullable=True
    )  # Admin comments

    # Timestamp (IMMUTABLE)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False, index=True
    )

    # Relationships
    # customization = relationship("Customization", back_populates="approvals")
    # visual_proof = relationship("VisualProof")
    # approved_by = relationship("User")

    __table_args__ = (
        Index(
            "ix_customization_approvals_customization_decision",
            "customization_id",
            "decision",
        ),
    )

    def __repr__(self) -> str:
        return f"<CustomizationApproval id={self.id} customization_id={self.customization_id} decision={self.decision}>"


class CustomizationAuditLog(Base):
    """
    Comprehensive audit trail for all customization events.

    PURPOSE:
    - Dispute resolution
    - Compliance
    - Debugging
    - Analytics

    RETENTION: FOREVER
    IMMUTABILITY: ABSOLUTE
    """

    __tablename__ = "customization_audit_logs"

    # Primary identity
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # Customization relationship
    customization_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("customizations.id"), nullable=False, index=True
    )

    # Event details
    event_type: Mapped[str] = mapped_column(
        String(100), nullable=False, index=True
    )  # e.g., "CREATED", "SUBMITTED", "APPROVED", "REJECTED", "FROZEN"
    event_description: Mapped[str] = mapped_column(Text, nullable=False)

    # Actor information
    actor_user_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=True
    )  # NULL for system events
    actor_role: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    actor_ip_address: Mapped[Optional[str]] = mapped_column(String(45), nullable=True)

    # State change
    old_status: Mapped[Optional[CustomizationStatus]] = mapped_column(
        SAEnum(CustomizationStatus), nullable=True
    )
    new_status: Mapped[Optional[CustomizationStatus]] = mapped_column(
        SAEnum(CustomizationStatus), nullable=True
    )

    # Metadata
    extra_data: Mapped[Optional[dict]] = mapped_column(
        JSON, nullable=True
    )  # Additional context

    # Timestamp (IMMUTABLE)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False, index=True
    )

    # Relationships
    # customization = relationship("Customization")
    # actor = relationship("User")

    __table_args__ = (
        Index(
            "ix_customization_audit_logs_customization_event",
            "customization_id",
            "event_type",
        ),
    )

    def __repr__(self) -> str:
        return f"<CustomizationAuditLog id={self.id} customization_id={self.customization_id} event={self.event_type}>"


class SavedDesign(Base):
    """
    User's saved product design template (pre-order).
    Stores the full structured mapping of all brand areas and configurations.
    """

    __tablename__ = "saved_designs"

    # Primary identity
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # Relationships
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=False, index=True
    )
    product_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("products.id"), nullable=False, index=True
    )
    product = relationship("Product", lazy="joined")

    # Customization data
    color_selection: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    customization_description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    
    # JSON payload capturing all zones: { "chest": { logo: "...", customText: "...", ... }, ... }
    zones_data: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now()
    )

    def __repr__(self) -> str:
        return f"<SavedDesign id={self.id} user_id={self.user_id} product_id={self.product_id}>"

