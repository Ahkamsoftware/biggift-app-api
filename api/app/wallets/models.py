"""
Wallet Models

Wallet represents ownership of funds WITHOUT storing balance.
Balance is calculated from ledger entries.

CRITICAL RULES:
1. vendor_id is MANDATORY and IMMUTABLE
2. Wallets cannot be deleted, only closed (status = CLOSED)
3. No balance field (calculated from ledger)
4. One wallet per vendor (for VENDOR type)
5. One wallet per employee (for EMPLOYEE type)
"""

from datetime import datetime
from decimal import Decimal
from typing import Optional
from sqlalchemy import (
    Integer,
    String,
    Boolean,
    DateTime,
    ForeignKey,
    Enum as SAEnum,
    Index,
    CheckConstraint,
    UniqueConstraint,
    Numeric,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.sql import func
from app.core.db import Base
from app.wallets.enums import WalletType, WalletStatus


class Wallet(Base):
    """
    Wallet ownership model.

    Represents who owns money, but does NOT store balance.
    Balance is calculated from ledger_entries table.

    Ownership Rules:
    - Vendor Wallet: vendor_id set, employee_id null
    - Employee Wallet: vendor_id set (employer), employee_id set
    - System Wallet: vendor_id = 0 (platform), employee_id null
    """

    __tablename__ = "wallets"

    # Primary key
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # Wallet type
    wallet_type: Mapped[WalletType] = mapped_column(
        SAEnum(WalletType), nullable=False, index=True
    )

    # TENANT ASSOCIATION (MANDATORY, IMMUTABLE)
    # Every wallet MUST belong to a vendor (or vendor_id=0 for system wallet)
    vendor_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("vendors.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )

    # Employee association (only for EMPLOYEE wallets)
    employee_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("employee_profiles.id", ondelete="RESTRICT"),
        nullable=True,
        index=True,
    )

    # Wallet status
    status: Mapped[WalletStatus] = mapped_column(
        SAEnum(WalletStatus),
        nullable=False,
        default=WalletStatus.ACTIVE,
        index=True,
    )

    # Optimistic locking (prevents concurrent modification)
    version: Mapped[int] = mapped_column(Integer, default=1, nullable=False)

    # Denormalized Balance (Remediation for high-performance scale)
    balance: Mapped[Decimal] = mapped_column(
        Numeric(15, 2), default=Decimal("0.00"), nullable=False
    )

    # Audit fields
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now(), nullable=False
    )
    closed_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    closed_reason: Mapped[str | None] = mapped_column(String(500), nullable=True)

    # Table constraints
    __table_args__ = (
        # Employee ID must be null for non-employee wallets
        CheckConstraint(
            "(wallet_type = 'EMPLOYEE' AND employee_id IS NOT NULL) OR "
            "(wallet_type != 'EMPLOYEE' AND employee_id IS NULL)",
            name="ck_employee_id_consistency",
        ),
        # Composite index for vendor-scoped queries
        Index("ix_wallets_vendor_status", "vendor_id", "status"),
        Index("ix_wallets_vendor_type", "vendor_id", "wallet_type"),
    )

    def __repr__(self) -> str:
        return (
            f"<Wallet id={self.id} type={self.wallet_type} "
            f"vendor_id={self.vendor_id} status={self.status}>"
        )

    @property
    def is_active(self) -> bool:
        """Check if wallet can perform transactions."""
        return self.status == WalletStatus.ACTIVE

    @property
    def is_vendor_wallet(self) -> bool:
        """Check if this is a vendor wallet."""
        return self.wallet_type == WalletType.VENDOR

    @property
    def is_employee_wallet(self) -> bool:
        """Check if this is an employee wallet."""
        return self.wallet_type == WalletType.EMPLOYEE

    @property
    def is_system_wallet(self) -> bool:
        """Check if this is a system wallet."""
        return self.wallet_type == WalletType.SYSTEM


class VoucherPurchaseRequest(Base):
    """
    Vendor request to purchase Biggy Points (Wallet top-up).
    """

    __tablename__ = "voucher_purchase_requests"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    vendor_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("vendors.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    requested_by_id: Mapped[int] = mapped_column(Integer, nullable=False)

    amount: Mapped[Decimal] = mapped_column(Numeric(15, 2), nullable=False)
    status: Mapped[str] = mapped_column(
        String(20), default="pending", index=True
    )  # pending, approved, rejected

    payment_reference: Mapped[str | None] = mapped_column(String(200), nullable=True)
    admin_notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    processed_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    processed_by_id: Mapped[int | None] = mapped_column(Integer, nullable=True)

    def __repr__(self) -> str:
        return f"<VoucherPurchaseRequest id={self.id} vendor_id={self.vendor_id} amount={self.amount} status={self.status}>"


class Voucher(Base):
    """
    Biggy Points Voucher system.
    Vendors generate codes that employees can redeem for points.
    """

    __tablename__ = "vouchers"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    code: Mapped[str] = mapped_column(
        String(20), unique=True, index=True, nullable=False
    )
    amount: Mapped[Decimal] = mapped_column(Numeric(15, 2), nullable=False)

    # Ownership (who generated this voucher)
    vendor_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("vendors.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Expiry
    expiry_date: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)

    # Status
    is_redeemed: Mapped[bool] = mapped_column(
        Boolean, default=False, nullable=False, index=True
    )

    # Redemption info
    redeemed_by_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=True, index=True
    )
    redeemed_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now(), nullable=False
    )

    def __repr__(self) -> str:
        return f"<Voucher code={self.code} amount={self.amount} redeemed={self.is_redeemed}>"
