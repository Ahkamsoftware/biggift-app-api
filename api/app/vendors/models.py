"""
Vendor Models for BigWish Platform

Vendor represents a tenant (brand store/company) in the multi-tenancy architecture.
This is a first-class domain entity that exists independently of users.

Each vendor is an isolated data boundary - all vendor-scoped data must reference vendor_id.
"""

from datetime import datetime
from sqlalchemy import (
    Integer,
    String,
    Boolean,
    DateTime,
    Text,
    JSON,
    Enum as SAEnum,
    Index,
    CheckConstraint,
    UniqueConstraint,
    ForeignKey,
    Numeric,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func
from app.core.db import Base
from enum import Enum
from decimal import Decimal


class VendorStatus(str, Enum):
    """Vendor lifecycle status"""

    PENDING = "PENDING"  # Application submitted, awaiting admin approval
    ACTIVE = "ACTIVE"    # Approved and operational
    REJECTED = "REJECTED"  # Application rejected by admin
    SUSPENDED = "SUSPENDED"  # Temporarily disabled by admin
    ARCHIVED = "ARCHIVED"  # Soft-deleted


class SubscriptionTier(str, Enum):
    """Vendor subscription/billing tier"""

    FREE = "FREE"
    BRONZE = "BRONZE"
    SILVER = "SILVER"
    GOLD = "GOLD"
    PLATINUM = "PLATINUM"
    ENTERPRISE = "ENTERPRISE"


class Vendor(Base):
    """
    Vendor (Tenant) Entity - Represents a brand store/company.

    This is the foundation of multi-tenancy. Each vendor is:
    - One company operating on the platform
    - One isolated data boundary
    - One independent business entity

    All vendor-scoped data (products, orders, wallets, employees) MUST reference vendor_id.
    """

    __tablename__ = "vendors"

    # Primary identifier (immutable tenant ID)
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # NEW: Business ID (e.g., BS001)
    business_id: Mapped[str | None] = mapped_column(
        String(20), nullable=True, unique=True, index=True
    )

    # Business identity
    company_name: Mapped[str] = mapped_column(
        String(200), nullable=False, unique=True, index=True
    )
    slug: Mapped[str] = mapped_column(
        String(100), nullable=False, unique=True, index=True
    )  # URL-safe identifier

    # Lifecycle management
    status: Mapped[VendorStatus] = mapped_column(
        SAEnum(VendorStatus, native_enum=False, length=20),
        nullable=False,
        server_default="PENDING",
        index=True,
    )

    # Subscription/billing
    subscription_tier: Mapped[SubscriptionTier] = mapped_column(
        SAEnum(SubscriptionTier, native_enum=False, length=20),
        nullable=False,
        server_default="BRONZE",
    )

    # Legal/business information
    business_registration_number: Mapped[str | None] = mapped_column(
        String(100), nullable=True, unique=True, index=True
    )
    tax_id: Mapped[str | None] = mapped_column(String(100), nullable=True)

    # Business address
    business_address: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Branding
    company_logo_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    company_description: Mapped[str | None] = mapped_column(Text, nullable=True)
    website: Mapped[str | None] = mapped_column(String(255), nullable=True)

    # Application/Contact Information (for PENDING status vendors)
    contact_name: Mapped[str | None] = mapped_column(String(200), nullable=True)
    contact_email: Mapped[str | None] = mapped_column(String(255), nullable=True, index=True)
    contact_phone: Mapped[str | None] = mapped_column(String(20), nullable=True)
    industry: Mapped[str | None] = mapped_column(String(100), nullable=True)
    number_of_employees: Mapped[str | None] = mapped_column(String(50), nullable=True)
    application_message: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Notification & Threshold Configurations (V4)
    wallet_threshold_limit: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), server_default="100.00", nullable=False,
        comment="Minimum balance threshold for dashboard alerts"
    )
    low_stock_notification: Mapped[bool] = mapped_column(
        Boolean, server_default="true", nullable=False,
        comment="Whether to receive alerts when catalog products are low on stock"
    )
    low_stock_threshold: Mapped[int] = mapped_column(
        Integer, server_default="10", nullable=False,
        comment="Default threshold for low stock alerts"
    )
    custom_invite_message: Mapped[str | None] = mapped_column(
        Text, nullable=True,
        comment="Custom branded message for employee invitations"
    )

    # Flexible extra data (payment terms, bank details, custom fields)
    # NOTE: Sensitive data should be encrypted before storing
    extra_data: Mapped[dict | None] = mapped_column(JSON, nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Audit fields
    created_by_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    
    # Approval tracking
    approved_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    approved_by_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    
    # Rejection tracking
    rejected_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    rejected_by_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    rejection_reason: Mapped[str | None] = mapped_column(Text, nullable=True)
    
    # Suspension tracking
    suspended_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    suspended_by_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    suspension_reason: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Indexes for common queries
    __table_args__ = (
        Index("ix_vendors_status_created", "status", "created_at"),
        Index("ix_vendors_tier", "subscription_tier"),
    )

    def __repr__(self) -> str:
        return f"<Vendor id={self.id} company={self.company_name} status={self.status}>"

    @property
    def is_pending(self) -> bool:
        """Check if vendor application is pending approval"""
        return self.status == VendorStatus.PENDING

    @property
    def is_active(self) -> bool:
        """Check if vendor is currently active"""
        return self.status == VendorStatus.ACTIVE

    @property
    def is_rejected(self) -> bool:
        """Check if vendor application was rejected"""
        return self.status == VendorStatus.REJECTED

    @property
    def is_suspended(self) -> bool:
        """Check if vendor is suspended"""
        return self.status == VendorStatus.SUSPENDED


class VendorCuration(Base):
    """
    Curated product selection for a vendor.
    Determines which products are visible to the vendor's employees.
    """

    __tablename__ = "vendor_curations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    vendor_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("vendors.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    product_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("products.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    vendor = relationship("Vendor", foreign_keys=[vendor_id], lazy="joined")

    # Audit
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    created_by_id: Mapped[int] = mapped_column(Integer, nullable=False)

    # Ensure unique vendor-product mapping
    __table_args__ = (
        UniqueConstraint("vendor_id", "product_id", name="uq_vendor_product_curation"),
        Index("ix_vendor_curations_created_by", "created_by_id"),
    )

    def __repr__(self) -> str:
        return (
            f"<VendorCuration vendor_id={self.vendor_id} product_id={self.product_id}>"
        )
