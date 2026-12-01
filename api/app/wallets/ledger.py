"""
Ledger Entry Model

Immutable transaction records - the source of truth for all money.

CRITICAL RULES:
1. Ledger entries are NEVER updated or deleted
2. Amount is always positive (type determines direction)
3. Balance = SUM(CREDIT) - SUM(DEBIT)
4. Every entry has a reason and reference
5. Idempotency key prevents duplicates
6. vendor_id is denormalized for query performance
"""

from datetime import datetime
from decimal import Decimal
from sqlalchemy import (
    BigInteger,
    Integer,
    Numeric,
    String,
    DateTime,
    ForeignKey,
    Enum as SAEnum,
    Index,
    CheckConstraint,
    UniqueConstraint,
    JSON,
)
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.sql import func
from app.core.db import Base
from app.wallets.enums import TransactionType, TransactionReason
import uuid
from sqlalchemy import event


class LedgerEntry(Base):
    """
    Immutable ledger entry - source of truth for all financial transactions.

    Every rupee that moves through the system is recorded here.
    Entries are NEVER updated or deleted - corrections are made via
    reversing entries.

    Balance Calculation:
        balance = SUM(amount WHERE type='CREDIT') - SUM(amount WHERE type='DEBIT')

    Idempotency:
        idempotency_key ensures duplicate transactions are rejected.
        Frontend should generate: f"{user_id}_{cart_hash}_{timestamp}"

    Transaction Grouping:
        transaction_id groups related entries (e.g., allocation debit + credit)
    """

    __tablename__ = "ledger_entries"

    # Primary key
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # Transaction grouping (same transaction_id = atomic operation)
    transaction_id: Mapped[str] = mapped_column(
        String(36),
        nullable=False,
        index=True,
        default=lambda: str(uuid.uuid4()),
    )

    # Wallet association
    wallet_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("wallets.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )

    # TENANT ASSOCIATION (denormalized for query performance)
    # Copied from wallet.vendor_id at creation time
    vendor_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("vendors.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )

    # Transaction details
    type: Mapped[TransactionType] = mapped_column(
        SAEnum(TransactionType), nullable=False, index=True
    )

    # Amount (ALWAYS POSITIVE, type determines direction)
    amount: Mapped[Decimal] = mapped_column(Numeric(15, 2), nullable=False)

    # Business reason for transaction
    reason: Mapped[TransactionReason] = mapped_column(
        SAEnum(TransactionReason), nullable=False, index=True
    )

    # External reference (order_id, payment_txn_id, allocation_batch_id, etc.)
    reference: Mapped[str] = mapped_column(String(200), nullable=False, index=True)

    # Flexible audit data (IP, user agent, session, order items, etc.)
    # Note: 'metadata' is reserved by SQLAlchemy, so we use 'extra_data'
    extra_data: Mapped[dict | None] = mapped_column(JSON, nullable=True)

    # Idempotency key (prevents duplicate transactions)
    idempotency_key: Mapped[str] = mapped_column(
        String(200), nullable=False, unique=True, index=True
    )

    # Audit trail
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False, index=True
    )

    created_by: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )

    # Table constraints
    __table_args__ = (
        # Amount must be positive
        CheckConstraint("amount > 0", name="ck_ledger_amount_positive"),
        # Composite indexes for common queries
        Index("ix_ledger_wallet_created", "wallet_id", "created_at"),
        Index("ix_ledger_vendor_created", "vendor_id", "created_at"),
        Index("ix_ledger_vendor_type", "vendor_id", "type"),
        Index("ix_ledger_transaction_type", "transaction_id", "type"),
        Index("ix_ledger_reference", "reference"),
        # Performance index for balance calculation
        Index("ix_ledger_wallet_type_amount", "wallet_id", "type", "amount"),
    )

    def __repr__(self) -> str:
        return (
            f"<LedgerEntry id={self.id} wallet_id={self.wallet_id} "
            f"type={self.type} amount={self.amount} reason={self.reason}>"
        )

    @property
    def is_credit(self) -> bool:
        """Check if this is a credit (money added)."""
        return self.type == TransactionType.CREDIT

    @property
    def is_debit(self) -> bool:
        """Check if this is a debit (money removed)."""
        return self.type == TransactionType.DEBIT

    @property
    def signed_amount(self) -> Decimal:
        """
        Get amount with sign based on type.
        CREDIT = positive, DEBIT = negative
        """
        return self.amount if self.is_credit else -self.amount


# --- IMMUTABILITY ENFORCEMENT ---
@event.listens_for(LedgerEntry, "before_update")
def prohibit_ledger_update(mapper, connection, target):
    """Prevent updates to ledger entries."""
    raise RuntimeError("Ledger entries are immutable and cannot be updated.")


@event.listens_for(LedgerEntry, "before_delete")
def prohibit_ledger_delete(mapper, connection, target):
    """Prevent deletion of ledger entries."""
    raise RuntimeError("Ledger entries are immutable and cannot be deleted.")
