"""
Profile Models for BigWish Platform

Profiles represent business context for users. Each user has exactly ONE profile
based on their user_type. Profiles are separate from identity (User model).

Profile Types:
- AdminProfile: SUPER_ADMIN, ADMIN
- VendorProfile: VENDOR_ADMIN
- EmployeeProfile: VENDOR_EMPLOYEE
- UserProfile: NORMAL_USER
"""

from datetime import datetime, date
from typing import Optional
from sqlalchemy import (
    Integer,
    String,
    Boolean,
    DateTime,
    Date,
    Text,
    ForeignKey,
    JSON,
    Enum as SAEnum,
    Index,
    CheckConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func
from app.core.db import Base
from enum import Enum


class AdminProfile(Base):
    """
    Profile for SUPER_ADMIN and ADMIN user types.
    Stores admin-specific context and preferences.
    """

    __tablename__ = "admin_profiles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # 1-to-1 relationship with User
    user_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
        index=True,
    )

    user: Mapped["User"] = relationship(
        "User", back_populates="admin_profile", foreign_keys=[user_id]
    )

    # Admin information
    display_name: Mapped[str] = mapped_column(String(200), nullable=False)
    title: Mapped[str | None] = mapped_column(String(100), nullable=True)
    department: Mapped[str | None] = mapped_column(String(100), nullable=True)

    # Missing fields from audit
    phone: Mapped[str | None] = mapped_column(String(20), nullable=True)
    bio: Mapped[str | None] = mapped_column(Text, nullable=True)
    location: Mapped[str | None] = mapped_column(String(255), nullable=True)
    city: Mapped[str | None] = mapped_column(String(100), nullable=True)
    country: Mapped[str | None] = mapped_column(String(100), nullable=True)
    timezone: Mapped[str] = mapped_column(
        String(100), default="UTC", server_default="UTC", nullable=False
    )
    profile_image_url: Mapped[str | None] = mapped_column(String(500), nullable=True)

    # Organization management (only for ADMIN, not SUPER_ADMIN)
    managed_organization_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    first_name: Mapped[str | None] = mapped_column(String(100), nullable=True)
    last_name: Mapped[str | None] = mapped_column(String(100), nullable=True)

    # Admin settings (dashboard preferences, notification thresholds, etc.)
    admin_settings: Mapped[dict | None] = mapped_column(JSON, nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.current_timestamp(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime,
        server_default=func.current_timestamp(),
        onupdate=func.current_timestamp(),
        nullable=False,
    )

    def __repr__(self) -> str:
        return f"<AdminProfile id={self.id} user_id={self.user_id} name={self.display_name},profile_image_url={self.profile_image_url}>"


class VendorProfile(Base):
    """
    Profile for VENDOR_ADMIN user type.
    Stores vendor admin-specific context and preferences.

    CRITICAL: vendor_id is IMMUTABLE after creation. This prevents vendor reassignment
    attacks and maintains clean audit trails.
    """

    __tablename__ = "vendor_profiles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # 1-to-1 relationship with User
    user_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
        index=True,
    )

    user: Mapped["User"] = relationship(
        "User", back_populates="vendor_profile", foreign_keys=[user_id]
    )

    # TENANT ASSOCIATION (IMMUTABLE)
    # Links this admin to their vendor (brand store/company)
    vendor_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("vendors.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )

    vendor: Mapped["Vendor"] = relationship("Vendor", lazy="joined")

    @property
    def company_name(self) -> str:
        return self.vendor.company_name if self.vendor else ""
        
    @property
    def business_registration_number(self) -> str:
        return self.vendor.business_registration_number if self.vendor else ""
        
    @property
    def tax_id(self) -> str:
        return self.vendor.tax_id if self.vendor else ""
        
    @property
    def business_address(self) -> str:
        return self.vendor.business_address if self.vendor else ""
        
    @property
    def company_logo_url(self) -> str:
        return self.vendor.company_logo_url if self.vendor else ""
        
    @property
    def payment_terms(self) -> dict:
        return self.vendor.extra_data.get("payment_terms") if self.vendor and self.vendor.extra_data else None
        
    @property
    def bank_details(self) -> dict:
        return self.vendor.extra_data.get("bank_details") if self.vendor and self.vendor.extra_data else None
        
    @property
    def vendor_tier(self) -> str:
        return self.vendor.subscription_tier if self.vendor else "BRONZE"

    # Admin information
    display_name: Mapped[str] = mapped_column(String(200), nullable=False)
    title: Mapped[str | None] = mapped_column(String(100), nullable=True)
    department: Mapped[str | None] = mapped_column(String(100), nullable=True)

    # Admin-specific settings (dashboard preferences, notification settings, etc.)
    admin_settings: Mapped[dict | None] = mapped_column(JSON, nullable=True)

    # Verification status (for admin account verification)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    verified_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.current_timestamp(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime,
        server_default=func.current_timestamp(),
        onupdate=func.current_timestamp(),
        nullable=False,
    )

    def __repr__(self) -> str:
        return f"<VendorProfile id={self.id} user_id={self.user_id} vendor_id={self.vendor_id}>"


class EmployeeProfile(Base):
    """
    Profile for VENDOR_EMPLOYEE user type.
    Stores employee-specific information and links to vendor company.

    CRITICAL: vendor_id is IMMUTABLE after creation. This prevents vendor reassignment
    attacks and maintains clean audit trails.
    """

    __tablename__ = "employee_profiles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # 1-to-1 relationship with User
    user_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
        index=True,
    )

    user: Mapped["User"] = relationship(
        "User",
        back_populates="employee_profile",
        foreign_keys=[user_id],
    )

    # TENANT ASSOCIATION (IMMUTABLE)
    # Links this employee to their vendor (brand store/company)
    vendor_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("vendors.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )

    vendor: Mapped["Vendor"] = relationship("Vendor", lazy="joined")

    # Employee information
    employee_id: Mapped[str | None] = mapped_column(
        String(50), nullable=True
    )  # Company-specific employee ID
    full_name: Mapped[str] = mapped_column(String(200), nullable=False)
    phone_number: Mapped[str | None] = mapped_column(String(20), nullable=True)
    department: Mapped[str | None] = mapped_column(String(100), nullable=True)
    job_title: Mapped[str | None] = mapped_column(String(100), nullable=True)

    # Reporting structure
    manager_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=True
    )

    manager: Mapped[Optional["User"]] = relationship(
        "User",
        foreign_keys=[manager_id],
    )

    # Employment details
    hire_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    work_location: Mapped[str | None] = mapped_column(String(200), nullable=True)

    # Employee settings (wallet view, commission preferences, etc.)
    wallet_settings: Mapped[dict | None] = mapped_column(JSON, nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.current_timestamp(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime,
        server_default=func.current_timestamp(),
        onupdate=func.current_timestamp(),
        nullable=False,
    )

    # Composite index for vendor-employee queries
    __table_args__ = (
        Index("ix_employee_profiles_vendor_employee", "vendor_id", "employee_id"),
        Index("ix_employee_profiles_manager_id", "manager_id"),
    )

    def __repr__(self) -> str:
        return f"<EmployeeProfile id={self.id} name={self.full_name} vendor_id={self.vendor_id}>"


class UserProfile(Base):
    """
    Profile for NORMAL_USER user type.
    Stores end-user personal information and preferences.
    """

    __tablename__ = "user_profiles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # 1-to-1 relationship with User
    user_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
        index=True,
    )

    user: Mapped["User"] = relationship(
        "User", back_populates="user_profile", foreign_keys=[user_id]
    )

    # Personal information
    full_name: Mapped[str] = mapped_column(String(200), nullable=False)
    phone_number: Mapped[str | None] = mapped_column(String(20), nullable=True)

    # Address references (addresses stored in separate table)
    default_shipping_address_id: Mapped[int | None] = mapped_column(
        Integer, nullable=True
    )
    default_billing_address_id: Mapped[int | None] = mapped_column(
        Integer, nullable=True
    )

    # Gift preferences (occasions, preferences, reminders)
    gift_preferences: Mapped[dict | None] = mapped_column(JSON, nullable=True)

    # Corporate affiliation (for B2B users)
    corporate_affiliation: Mapped[str | None] = mapped_column(
        String(200), nullable=True
    )

    # Loyalty program
    loyalty_points: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.current_timestamp(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime,
        server_default=func.current_timestamp(),
        onupdate=func.current_timestamp(),
        nullable=False,
    )

    def __repr__(self) -> str:
        return f"<UserProfile id={self.id} name={self.full_name} loyalty_points={self.loyalty_points}>"


class Address(Base):
    """
    Stored addresses for users (Shipping/Billing).
    Can be tagged as 'office', 'home', etc.
    One address can be marked as default for a user.
    """

    __tablename__ = "addresses"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    label: Mapped[str | None] = mapped_column(
        String(50), nullable=True
    )  # home, office, etc.
    full_name: Mapped[str] = mapped_column(String(200), nullable=False)
    phone: Mapped[str] = mapped_column(String(20), nullable=False)

    line1: Mapped[str] = mapped_column(String(255), nullable=False)
    line2: Mapped[str | None] = mapped_column(String(255), nullable=True)
    city: Mapped[str] = mapped_column(String(100), nullable=False)
    state: Mapped[str] = mapped_column(String(100), nullable=False)
    pincode: Mapped[str] = mapped_column(String(20), nullable=False)
    country: Mapped[str] = mapped_column(String(100), default="India", nullable=False)

    is_default: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.current_timestamp(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime,
        server_default=func.current_timestamp(),
        onupdate=func.current_timestamp(),
        nullable=False,
    )

    def __repr__(self) -> str:
        return f"<Address id={self.id} user_id={self.user_id} label={self.label} default={self.is_default}>"


# Late imports for SQLAlchemy mapper resolution
from app.users.models import User
from app.vendors.models import Vendor
