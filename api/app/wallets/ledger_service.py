"""
Ledger Service

Operations for creating and querying immutable ledger entries.

CRITICAL RULES:
1. Ledger entries are NEVER updated or deleted
2. Idempotency keys prevent duplicate transactions
3. vendor_id is denormalized from wallet for query performance
4. transaction_id groups related entries (e.g., allocation = debit + credit)
"""

from datetime import datetime
from decimal import Decimal
from typing import Optional, List, Dict, Any
import uuid
from sqlalchemy import select, func, case
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.exc import IntegrityError
from app.wallets.ledger import LedgerEntry
from app.wallets.models import Wallet
from app.wallets.enums import TransactionType, TransactionReason
from app.audit.service import audit_service
from app.audit.enums import AuditAction, AuditEntity


class DuplicateTransactionError(Exception):
    """Transaction with this idempotency key already exists."""

    pass


class InsufficientFundsError(Exception):
    """Wallet has insufficient balance for debit."""

    def __init__(self, message: str, current_balance: Decimal):
        super().__init__(message)
        self.current_balance = current_balance


import hashlib

class LedgerService:
    """Service for ledger entry operations."""

    @staticmethod
    def generate_idempotency_key(
        wallet_id: int,
        reference: str,
        amount: Decimal,
        type: TransactionType,
        reason: TransactionReason,
    ) -> str:
        """
        Generate a standardized server-side idempotency key.
        Format: SHA256(wallet_id:reference:amount:type:reason)
        """
        raw_key = f"{wallet_id}:{reference}:{amount}:{type.value}:{reason.value}"
        return hashlib.sha256(raw_key.encode()).hexdigest()

    @staticmethod
    async def create_ledger_entry(
        db: AsyncSession,
        wallet_id: int,
        type: TransactionType,
        amount: Decimal,
        reason: TransactionReason,
        reference: str,
        created_by: int,
        idempotency_key: Optional[str] = None,
        extra_data: Optional[Dict[str, Any]] = None,
        transaction_id: Optional[str] = None,
    ) -> LedgerEntry:
        """
        Create a single ledger entry.
        If idempotency_key is not provided, it is derived from the transaction details.
        """
        if not idempotency_key:
            idempotency_key = LedgerService.generate_idempotency_key(
                wallet_id, reference, amount, type, reason
            )
        # Validate amount
        if amount <= 0:
            raise ValueError(f"Amount must be positive, got {amount}")

        # Check for duplicate
        result = await db.execute(
            select(LedgerEntry).where(LedgerEntry.idempotency_key == idempotency_key)
        )
        existing = result.scalar_one_or_none()

        if existing:
            raise DuplicateTransactionError(
                f"Transaction with idempotency key '{idempotency_key}' already exists"
            )

        # Get wallet with lock to denormalize vendor_id and update balance atomically
        result = await db.execute(
            select(Wallet).where(Wallet.id == wallet_id).with_for_update()
        )
        wallet = result.scalar_one()

        # Generate transaction ID if not provided
        if transaction_id is None:
            transaction_id = str(uuid.uuid4())

        # Create ledger entry
        entry = LedgerEntry(
            transaction_id=transaction_id,
            wallet_id=wallet_id,
            vendor_id=wallet.vendor_id,  # Denormalized for performance
            type=type,
            amount=amount,
            reason=reason,
            reference=reference,
            extra_data=extra_data or {},
            idempotency_key=idempotency_key,
            created_by=created_by,
        )

        # Update denormalized balance (Remediation)
        if type == TransactionType.CREDIT:
            wallet.balance += amount
        elif type == TransactionType.DEBIT:
            if wallet.balance < amount:
                raise InsufficientFundsError(
                    f"Insufficient funds in wallet {wallet_id}. "
                    f"Available: {wallet.balance}, Requested: {amount}",
                    current_balance=wallet.balance,
                )
            wallet.balance -= amount

        db.add(entry)

        # Financial Audit Logging
        await audit_service.log_action(
            db,
            user_id=created_by,
            action=AuditAction.UPDATE,
            entity_type=AuditEntity.WALLET,
            entity_id=str(wallet_id),
            vendor_id=wallet.vendor_id,
            changes={
                "transaction_type": type.value,
                "amount": float(amount),
                "reason": reason.value,
                "reference": reference,
                "idempotency_key": idempotency_key,
                "new_balance": float(wallet.balance),
            },
        )

        try:
            await db.flush()
        except IntegrityError as e:
            if "idempotency_key" in str(e):
                raise DuplicateTransactionError(
                    f"Transaction with idempotency key '{idempotency_key}' already exists"
                )
            raise

        return entry

    @staticmethod
    async def create_paired_entries(
        db: AsyncSession,
        from_wallet_id: int,
        to_wallet_id: int,
        amount: Decimal,
        reason_debit: TransactionReason,
        reason_credit: TransactionReason,
        reference: str,
        created_by: int,
        idempotency_key_base: Optional[str] = None,
        extra_data: Optional[Dict[str, Any]] = None,
    ) -> tuple[LedgerEntry, LedgerEntry]:
        """
        Create paired ledger entries (debit from source, credit to destination).
        """
        # Generate shared transaction ID
        transaction_id = str(uuid.uuid4())

        # Create debit entry
        debit_entry = await LedgerService.create_ledger_entry(
            db=db,
            wallet_id=from_wallet_id,
            type=TransactionType.DEBIT,
            amount=amount,
            reason=reason_debit,
            reference=reference,
            created_by=created_by,
            idempotency_key=f"{idempotency_key_base}_debit" if idempotency_key_base else None,
            extra_data=extra_data,
            transaction_id=transaction_id,
        )

        # Create credit entry
        credit_entry = await LedgerService.create_ledger_entry(
            db=db,
            wallet_id=to_wallet_id,
            type=TransactionType.CREDIT,
            amount=amount,
            reason=reason_credit,
            reference=reference,
            created_by=created_by,
            idempotency_key=f"{idempotency_key_base}_credit" if idempotency_key_base else None,
            extra_data=extra_data,
            transaction_id=transaction_id,
        )

        return (debit_entry, credit_entry)

    @staticmethod
    async def get_transaction_history(
        db: AsyncSession,
        wallet_id: int,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
        limit: int = 100,
        offset: int = 0,
    ) -> List[LedgerEntry]:
        """
        Get transaction history for a wallet.
        """
        query = select(LedgerEntry).where(LedgerEntry.wallet_id == wallet_id)

        if start_date:
            query = query.where(LedgerEntry.created_at >= start_date)

        if end_date:
            query = query.where(LedgerEntry.created_at <= end_date)

        query = query.order_by(LedgerEntry.created_at.desc())
        query = query.limit(limit).offset(offset)

        result = await db.execute(query)
        entries = result.scalars().all()

        return list(entries)

    @staticmethod
    async def trace_transaction(
        db: AsyncSession,
        transaction_id: str,
    ) -> List[LedgerEntry]:
        """
        Get all ledger entries for a transaction.
        """
        result = await db.execute(
            select(LedgerEntry)
            .where(LedgerEntry.transaction_id == transaction_id)
            .order_by(LedgerEntry.created_at)
        )
        entries = result.scalars().all()

        return list(entries)

    @staticmethod
    async def get_entries_by_reference(
        db: AsyncSession,
        reference: str,
    ) -> List[LedgerEntry]:
        """
        Get all ledger entries for a reference (e.g., order_id).
        """
        result = await db.execute(
            select(LedgerEntry)
            .where(LedgerEntry.reference == reference)
            .order_by(LedgerEntry.created_at)
        )
        entries = result.scalars().all()

        return list(entries)

    @staticmethod
    async def check_idempotency(
        db: AsyncSession,
        idempotency_key: str,
    ) -> Optional[LedgerEntry]:
        """
        Check if transaction with idempotency key already exists.
        """
        result = await db.execute(
            select(LedgerEntry).where(LedgerEntry.idempotency_key == idempotency_key)
        )
        entry = result.scalar_one_or_none()

        return entry
