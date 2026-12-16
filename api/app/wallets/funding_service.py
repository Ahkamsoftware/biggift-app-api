"""
Funding Service

Handles voucher purchase and allocation operations.

Flow:
1. Vendor purchases vouchers (real money → Biggy Points)
2. Vendor allocates points to employees
3. Unused/expired points revert to vendor
"""

from datetime import datetime
from decimal import Decimal
from typing import Optional, Dict, Any, List
from sqlalchemy.ext.asyncio import AsyncSession
from app.wallets.wallet_service import WalletService, WalletNotFoundError
from app.wallets.ledger_service import LedgerService, InsufficientFundsError
from app.wallets.enums import TransactionType, TransactionReason
import uuid
import logging

logger = logging.getLogger(__name__)


class FundingService:
    """Service for voucher funding and allocation operations."""

    @staticmethod
    async def purchase_vouchers(
        db: AsyncSession,
        vendor_id: int,
        amount: Decimal,
        payment_reference: str,
        created_by: int,
        metadata: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        """
        Vendor purchases vouchers with real money.
        """
        # Get vendor wallet
        vendor_wallet = await WalletService.get_or_create_vendor_wallet(db, vendor_id)

        # Generate idempotency key
        idempotency_key = f"purchase_{vendor_id}_{payment_reference}"

        # Check for duplicate
        existing = await LedgerService.check_idempotency(db, idempotency_key)
        if existing:
            return {
                "status": "already_processed",
                "transaction_id": existing.transaction_id,
                "ledger_entry_id": existing.id,
                "amount": existing.amount,
            }

        # Create credit entry
        entry = await LedgerService.create_ledger_entry(
            db=db,
            wallet_id=vendor_wallet.id,
            type=TransactionType.CREDIT,
            amount=amount,
            reason=TransactionReason.VOUCHER_PURCHASE,
            reference=payment_reference,
            created_by=created_by,
            idempotency_key=idempotency_key,
            extra_data=metadata or {},
        )

        # Re-fetch wallet to confirm balance (optional but safe)
        await db.refresh(vendor_wallet)

        return {
            "status": "success",
            "transaction_id": entry.transaction_id,
            "ledger_entry_id": entry.id,
            "amount": entry.amount,
            "new_balance": vendor_wallet.balance,
            "created_at": entry.created_at,
        }

    @staticmethod
    async def admin_direct_credit(
        db: AsyncSession,
        vendor_id: int,
        amount: Decimal,
        reference: str,
        created_by: int,
        metadata: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        """
        Super Admin directly credits vendor's wallet (no payment required).
        """
        vendor_wallet = await WalletService.get_or_create_vendor_wallet(db, vendor_id)

        # Create credit entry
        entry = await LedgerService.create_ledger_entry(
            db=db,
            wallet_id=vendor_wallet.id,
            type=TransactionType.CREDIT,
            amount=amount,
            reason=TransactionReason.ADMIN_DIRECT_CREDIT,
            reference=reference or f"admin_{created_by}_{datetime.utcnow().timestamp()}",
            created_by=created_by,
            extra_data=metadata or {},
        )

        await db.refresh(vendor_wallet)

        return {
            "status": "success",
            "transaction_id": entry.transaction_id,
            "ledger_entry_id": entry.id,
            "amount": entry.amount,
            "new_balance": vendor_wallet.balance,
            "created_at": entry.created_at,
        }

    @staticmethod
    async def initiate_top_up(
        db: AsyncSession,
        amount: Decimal,
        user_id: int,
        user_type: str,
        metadata: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        """
        Initiate a top-up by creating a Razorpay order.
        Works for both vendoradmins and employees.
        """
        from app.orders.payment_service import payment_gateway_service
        import uuid

        receipt = f"topup_{uuid.uuid4().hex[:8]}"
        
        # Metadata for Razorpay
        razorpay_metadata = {
            "user_id": user_id,
            "user_type": user_type,
            "topup_request": "true"
        }
        if metadata:
            razorpay_metadata.update(metadata)

        # Create Razorpay Order
        razorpay_order = await payment_gateway_service.create_order(
            amount=amount,
            receipt=receipt,
            metadata=razorpay_metadata
        )

        return {
            "razorpay_order_id": razorpay_order["id"],
            "amount": amount,
            "currency": "INR",
            "receipt": receipt
        }

    @staticmethod
    async def allocate_to_employee(
        db: AsyncSession,
        vendor_id: int,
        employee_id: int,
        amount: Decimal,
        created_by: int,
        campaign_id: Optional[str] = None,
        expiry_date: Optional[datetime] = None,
        metadata: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        """
        Vendor allocates Biggy Points to employee.
        """
        # Get wallets with lock on vendor wallet
        vendor_wallet_basic = await WalletService.get_vendor_wallet(db, vendor_id)
        vendor_wallet = await WalletService.get_wallet_with_lock(
            db, vendor_wallet_basic.id
        )
        employee_wallet = await WalletService.get_or_create_employee_wallet(db, employee_id)

        # Verify employee belongs to vendor
        if employee_wallet.vendor_id != vendor_id:
            raise ValueError(
                f"Employee {employee_id} does not belong to vendor {vendor_id}"
            )

        # Check vendor balance (using denormalized field)
        if vendor_wallet.balance < amount:
            raise InsufficientFundsError(
                f"Insufficient balance: have {vendor_wallet.balance}, need {amount}",
                current_balance=vendor_wallet.balance,
            )

        # Generate idempotency key
        allocation_ref = campaign_id or str(uuid.uuid4())
        idempotency_key_base = f"allocation_{vendor_id}_{employee_id}_{allocation_ref}"

        # Check for duplicate
        existing = await LedgerService.check_idempotency(
            db, f"{idempotency_key_base}_debit"
        )
        if existing:
            return {
                "status": "already_processed",
                "transaction_id": existing.transaction_id,
                "amount": existing.amount,
            }

        # Prepare metadata
        allocation_metadata = metadata or {}
        allocation_metadata.update(
            {
                "vendor_id": vendor_id,
                "employee_id": employee_id,
                "campaign_id": campaign_id,
                "expiry_date": expiry_date.isoformat() if expiry_date else None,
            }
        )

        # Create paired entries
        debit_entry, credit_entry = await LedgerService.create_paired_entries(
            db=db,
            from_wallet_id=vendor_wallet.id,
            to_wallet_id=employee_wallet.id,
            amount=amount,
            reason_debit=TransactionReason.ALLOCATION_TO_EMPLOYEE,
            reason_credit=TransactionReason.ALLOCATION_FROM_VENDOR,
            reference=allocation_ref,
            created_by=created_by,
            idempotency_key_base=idempotency_key_base,
            extra_data=allocation_metadata,
        )

        # Re-fetch for latest state if needed, though memory objects are updated
        # Balances are already updated by create_paired_entries -> create_ledger_entry

        return {
            "status": "success",
            "transaction_id": debit_entry.transaction_id,
            "allocation_reference": allocation_ref,
            "amount": amount,
            "vendor_new_balance": vendor_wallet.balance,
            "employee_new_balance": employee_wallet.balance,
            "created_at": debit_entry.created_at,
        }

    @staticmethod
    async def bulk_allocate_to_employees(
        db: AsyncSession,
        vendor_id: int,
        employee_ids: List[int],
        amount_per_employee: Decimal,
        created_by: int,
        campaign_id: Optional[str] = None,
        expiry_date: Optional[datetime] = None,
        metadata: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        """
        Bulk allocate Biggy Points to multiple employees.
        """
        results = []
        success_count = 0
        failure_count = 0
        total_amount = amount_per_employee * len(employee_ids)

        # 1. Check vendor balance first (denormalized)
        vendor_wallet = await WalletService.get_vendor_wallet(db, vendor_id)
        vendor_balance = vendor_wallet.balance

        if vendor_balance < total_amount:
            raise InsufficientFundsError(
                f"Insufficient balance for bulk allocation. Need {total_amount}, have {vendor_balance}",
                current_balance=vendor_balance,
            )

        # 2. Process each employee
        for emp_id in employee_ids:
            try:
                # We use a subtransaction per employee if supported,
                # but here we'll just track results and the caller commits/rolls back.
                res = await FundingService.allocate_to_employee(
                    db=db,
                    vendor_id=vendor_id,
                    employee_id=emp_id,
                    amount=amount_per_employee,
                    created_by=created_by,
                    campaign_id=campaign_id,
                    expiry_date=expiry_date,
                    metadata=metadata,
                )
                results.append(
                    {
                        "employee_id": emp_id,
                        "status": "success",
                        "transaction_id": res["transaction_id"],
                    }
                )
                success_count += 1
            except Exception as e:
                logger.error(f"Failed to allocate to employee {emp_id}: {e}")
                results.append(
                    {"employee_id": emp_id, "status": "failed", "error": str(e)}
                )
                failure_count += 1

        return {
            "batch_id": campaign_id or str(uuid.uuid4()),
            "total_processed": len(employee_ids),
            "success_count": success_count,
            "failure_count": failure_count,
            "results": results,
            "total_allocated": amount_per_employee * success_count,
        }

    @staticmethod
    async def recall_allocation(
        db: AsyncSession,
        vendor_id: int,
        employee_id: int,
        amount: Decimal,
        reason: str,
        created_by: int,
        metadata: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        """
        Recall allocated points from employee.
        """
        # Get wallets with lock on employee wallet
        employee_wallet_basic = await WalletService.get_employee_wallet(db, employee_id)
        employee_wallet = await WalletService.get_wallet_with_lock(
            db, employee_wallet_basic.id
        )
        vendor_wallet = await WalletService.get_vendor_wallet(db, vendor_id)

        # Verify employee belongs to vendor
        if employee_wallet.vendor_id != vendor_id:
            raise ValueError(
                f"Employee {employee_id} does not belong to vendor {vendor_id}"
            )

        # Check employee balance (denormalized)
        if employee_wallet.balance < amount:
            raise InsufficientFundsError(
                f"Insufficient balance: have {employee_wallet.balance}, need {amount}",
                current_balance=employee_wallet.balance,
            )

        # Generate idempotency key
        recall_ref = f"recall_{employee_id}_{datetime.utcnow().timestamp()}"
        idempotency_key_base = f"recall_{vendor_id}_{employee_id}_{recall_ref}"

        # Prepare metadata
        recall_metadata = metadata or {}
        recall_metadata.update(
            {
                "vendor_id": vendor_id,
                "employee_id": employee_id,
                "recall_reason": reason,
            }
        )

        # Create paired entries
        debit_entry, credit_entry = await LedgerService.create_paired_entries(
            db=db,
            from_wallet_id=employee_wallet.id,
            to_wallet_id=vendor_wallet.id,
            amount=amount,
            reason_debit=TransactionReason.VOUCHER_EXPIRED,
            reason_credit=TransactionReason.VOUCHER_EXPIRED_REVERSAL,
            reference=recall_ref,
            created_by=created_by,
            idempotency_key_base=idempotency_key_base,
            extra_data=recall_metadata,
        )

        # Re-fetch for latest state if needed

        return {
            "status": "success",
            "transaction_id": debit_entry.transaction_id,
            "recall_reference": recall_ref,
            "amount": amount,
            "vendor_new_balance": vendor_wallet.balance,
            "employee_new_balance": employee_wallet.balance,
            "created_at": debit_entry.created_at,
        }

    @staticmethod
    async def personal_top_up(
        db: AsyncSession,
        employee_id: int,
        amount: Decimal,
        payment_reference: str,
        created_by: int,
        metadata: Optional[dict] = None,
    ) -> dict:
        """
        Employee manually tops up their Biggy Points wallet via Razorpay.
        """
        # 1. Get employee wallet
        from app.wallets.wallet_service import WalletService

        employee_wallet = await WalletService.get_employee_wallet(db, employee_id)

        # 2. Record Transaction in Ledger
        ledger_entry = await LedgerService.create_ledger_entry(
            db=db,
            wallet_id=employee_wallet.id,
            type=TransactionType.CREDIT,
            amount=amount,
            reason=TransactionReason.PERSONAL_TOP_UP,
            reference=payment_reference,
            created_by=created_by,
            idempotency_key=f"topup_{payment_reference}",
            extra_data=metadata,
        )

        # Refresh to get updated balance
        await db.refresh(employee_wallet)

        return {
            "transaction_id": ledger_entry.transaction_id,
            "ledger_id": ledger_entry.id,
            "wallet_id": employee_wallet.id,
            "new_balance": employee_wallet.balance,
        }

    @staticmethod
    async def vendor_top_up(
        db: AsyncSession,
        vendor_id: int,
        amount: Decimal,
        payment_reference: str,
        created_by: int,
        metadata: Optional[dict] = None,
    ) -> dict:
        """
        Vendor manually tops up their Biggy Points wallet via Razorpay.
        """
        vendor_wallet = await WalletService.get_or_create_vendor_wallet(db, vendor_id)

        ledger_entry = await LedgerService.create_ledger_entry(
            db=db,
            wallet_id=vendor_wallet.id,
            type=TransactionType.CREDIT,
            amount=amount,
            reason=TransactionReason.VENDOR_TOP_UP,
            reference=payment_reference,
            created_by=created_by,
            idempotency_key=f"vendor_topup_{payment_reference}",
            extra_data=metadata,
        )

        await db.refresh(vendor_wallet)

        return {
            "transaction_id": ledger_entry.transaction_id,
            "ledger_id": ledger_entry.id,
            "wallet_id": vendor_wallet.id,
            "new_balance": vendor_wallet.balance,
        }
