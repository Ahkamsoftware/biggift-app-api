from datetime import datetime
from sqlalchemy import Integer, String, Boolean, DateTime, ForeignKey, Enum as SAEnum, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func
from app.core.db import Base
from app.users.enums import UserType, UserStatus
from app.rbac.models import Role, UserRole

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from app.profiles.models import AdminProfile, VendorProfile, EmployeeProfile, UserProfile


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    email: Mapped[str] = mapped_column(String, unique=True, index=True, nullable=False)
    password_hash: Mapped[str | None] = mapped_column(String, nullable=True)

    user_type: Mapped[UserType] = mapped_column(
        SAEnum(UserType), nullable=False, index=True
    )
    status: Mapped[UserStatus] = mapped_column(
        SAEnum(UserStatus), nullable=False, default=UserStatus.ACTIVE, index=True
    )

    is_superuser: Mapped[bool] = mapped_column(Boolean, default=False)
    permissions_version: Mapped[int] = mapped_column(Integer, default=1, nullable=False)

    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now()
    )
    last_login_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    failed_login_attempts: Mapped[int] = mapped_column(
        Integer, default=0, nullable=False
    )
    locked_until: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    # 2FA / TOTP Fields
    totp_secret: Mapped[str | None] = mapped_column(String, nullable=True)
    is_totp_enabled: Mapped[bool] = mapped_column(
        Boolean, default=False, nullable=False
    )
    backup_codes: Mapped[str | None] = mapped_column(
        String, nullable=True
    )  # JSON string of hashed backup codes

    # Relationships
    admin_profile: Mapped["AdminProfile"] = relationship(
        "AdminProfile",
        back_populates="user",
        uselist=False,
        cascade="all, delete-orphan",
        lazy="joined",
    )

    vendor_profile: Mapped["VendorProfile"] = relationship(
        "VendorProfile",
        back_populates="user",
        uselist=False,
        cascade="all, delete-orphan",
        lazy="joined",  # read in async request paths (themes, tenancy); lazy load raised MissingGreenlet
    )

    employee_profile: Mapped["EmployeeProfile"] = relationship(
        "EmployeeProfile",
        back_populates="user",
        uselist=False,
        cascade="all, delete-orphan",
        primaryjoin="User.id==EmployeeProfile.user_id",
        foreign_keys="[EmployeeProfile.user_id]",
        lazy="joined",
    )

    user_profile: Mapped["UserProfile"] = relationship(
        "UserProfile",
        back_populates="user",
        uselist=False,
        cascade="all, delete-orphan",
    )

    # We use explicit lazy loading guidance to avoid async issues
    # Ambiguity resolution: UserRole has user_id and assigned_by_id.
    # We specify primaryjoin to use user_id.
    roles: Mapped[list["Role"]] = relationship(
        "Role",
        secondary="user_roles",
        primaryjoin="User.id==UserRole.user_id",
        secondaryjoin="Role.id==UserRole.role_id",
        viewonly=True,
        lazy="selectin",
    )

    @property
    def profile(self):
        """
        The tenant-bound profile (client admin or employee) carrying vendor_id,
        or None for platform admins and customers. Themes code relied on this
        attribute, which did not exist, so client admins got a 500 on theme lists.
        """
        from sqlalchemy import inspect as sa_inspect

        unloaded = sa_inspect(self).unloaded
        for name in ("vendor_profile", "employee_profile"):
            if name not in unloaded and getattr(self, name) is not None:
                return getattr(self, name)
        return None

    @property
    def full_name(self) -> str:
        """Safely get the user's full name based on loaded profiles to avoid MissingGreenlet."""
        from sqlalchemy import inspect
        try:
            insp = inspect(self)
            unloaded = insp.unloaded
            
            if "admin_profile" not in unloaded and self.admin_profile:
                return self.admin_profile.display_name
            if "employee_profile" not in unloaded and self.employee_profile:
                return self.employee_profile.full_name
            if "vendor_profile" not in unloaded and self.vendor_profile:
                return self.vendor_profile.display_name
            if "user_profile" not in unloaded and self.user_profile:
                return self.user_profile.full_name
        except Exception:
            pass
            
        return self.email.split('@')[0] if self.email else "Unknown"

    def __repr__(self) -> str:
        return f"<User id={self.id} email={self.email}>"


class EmployeeInvite(Base):
    """
    Stores invite tokens for employee onboarding.
    Token is hashed (SHA-256) before storage for security.
    Single-use tokens with 24-hour expiry.
    """

    __tablename__ = "employee_invites"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # FK to user (employee being invited)
    employee_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Hashed token (SHA-256) - plain token sent via email only
    token_hash: Mapped[str] = mapped_column(
        String(64), unique=True, nullable=False, index=True
    )

    # Expiry and usage tracking
    expires_at: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    is_used: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    used_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    # Audit trail
    created_by_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )

    def __repr__(self) -> str:
        return f"<EmployeeInvite id={self.id} employee_id={self.employee_id} is_used={self.is_used}>"


class BulkUploadBatch(Base):
    """
    Tracks bulk employee upload batches for monitoring and reporting.
    Provides audit trail and error tracking for bulk operations.
    """

    __tablename__ = "bulk_upload_batches"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # Unique batch identifier
    batch_id: Mapped[str] = mapped_column(
        String(100), unique=True, nullable=False, index=True
    )

    # Vendor context (which vendor this upload is for)
    vendor_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("vendors.id"), nullable=False, index=True
    )

    # Who uploaded
    uploaded_by_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=False
    )

    # File info
    filename: Mapped[str] = mapped_column(String(255), nullable=False)
    total_rows: Mapped[int] = mapped_column(Integer, nullable=False)

    # Results tracking
    successful_count: Mapped[int] = mapped_column(Integer, default=0)
    failed_count: Mapped[int] = mapped_column(Integer, default=0)
    skipped_count: Mapped[int] = mapped_column(Integer, default=0)

    # Status: processing, completed, failed
    status: Mapped[str] = mapped_column(String(50), default="processing", nullable=False)

    # Error details (JSON structure for failed rows)
    error_details: Mapped[dict | None] = mapped_column(JSON, nullable=True)

    # Performance metrics
    processing_time_ms: Mapped[int | None] = mapped_column(Integer, nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    completed_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    def __repr__(self) -> str:
        return f"<BulkUploadBatch id={self.batch_id} vendor={self.vendor_id} status={self.status}>"
