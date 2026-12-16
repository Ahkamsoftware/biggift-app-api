"""
Wallet Service

Core wallet operations including creation, balance calculation, and status management.

CRITICAL: Balance is NEVER stored, always calculated from ledger entries.
"""

from datetime import datetime
from decimal import Decimal
from typing import Optional, List
from sqlalchemy import select, func, update, and_
from sqlalchemy.ext.asyncio import AsyncSession
from app.wallets.models import Wallet, Voucher
from app.wallets.ledger import LedgerEntry
from app.wallets.enums import (
    WalletType,
    WalletStatus,
    TransactionType,
    TransactionReason,
)
from app.profiles.models import EmployeeProfile


class WalletNotFoundError(Exception):
    """Wallet does not exist."""

    pass


class WalletInactiveError(Exception):
    """Wallet is not active (frozen or closed)."""

    pass


class WalletOwnershipError(Exception):
    """Invalid wallet ownership configuration."""

    pass


class WalletService:
    """Service for wallet management operations."""

    @staticmethod
    async def create_wallet(
        db: AsyncSession,
        wallet_type: WalletType,
        vendor_id: int,
        employee_id: Optional[int] = None,
    ) -> Wallet:
        """
        Create a new wallet.
        """
        # Validate ownership rules
        if wallet_type == WalletType.EMPLOYEE and employee_id is None:
            raise WalletOwnershipError("Employee wallet requires employee_id")

        if wallet_type != WalletType.EMPLOYEE and employee_id is not None:
            raise WalletOwnershipError("Only employee wallets can have employee_id")

        # Check for existing wallet
        if wallet_type == WalletType.VENDOR:
            result = await db.execute(
                select(Wallet).where(
                    Wallet.vendor_id == vendor_id,
                    Wallet.wallet_type == WalletType.VENDOR,
                )
            )
            existing = result.scalar_one_or_none()

            if existing:
                raise WalletOwnershipError(
                    f"Vendor {vendor_id} already has a vendor wallet"
                )

        if wallet_type == WalletType.EMPLOYEE and employee_id:
            result = await db.execute(
                select(Wallet).where(Wallet.employee_id == employee_id)
            )
            existing = result.scalar_one_or_none()

            if existing:
                raise WalletOwnershipError(
                    f"Employee {employee_id} already has a wallet"
                )

        # Create wallet
        wallet = Wallet(
            wallet_type=wallet_type,
            vendor_id=vendor_id,
            employee_id=employee_id,
            status=WalletStatus.ACTIVE,
            version=1,
        )

        db.add(wallet)
        await db.flush()  # Get ID without committing

        return wallet

    @staticmethod
    async def get_wallet(db: AsyncSession, wallet_id: int) -> Wallet:
        """
        Get wallet by ID.
        """
        result = await db.execute(select(Wallet).where(Wallet.id == wallet_id))
        wallet = result.scalar_one_or_none()

        if not wallet:
            raise WalletNotFoundError(f"Wallet {wallet_id} not found")

        return wallet

    @staticmethod
    async def get_wallet_with_lock(db: AsyncSession, wallet_id: int) -> Wallet:
        """
        Get wallet with row-level lock (SELECT FOR UPDATE).
        """
        result = await db.execute(
            select(Wallet)
            .where(Wallet.id == wallet_id)
            .with_for_update()  # Row-level lock
        )
        wallet = result.scalar_one_or_none()

        if not wallet:
            raise WalletNotFoundError(f"Wallet {wallet_id} not found")

        return wallet

    @staticmethod
    async def calculate_balance(
        db: AsyncSession,
        wallet_id: int,
        as_of_date: Optional[datetime] = None,
    ) -> Decimal:
        """
        Calculate wallet balance. Returns CURRENT balance from denormalized field
        unless as_of_date is specified, in which case it re-calculates from ledger.
        """
        if as_of_date:
            from sqlalchemy import case  # Proper case import

            query = select(
                func.coalesce(
                    func.sum(
                        case(
                            (
                                LedgerEntry.type == TransactionType.CREDIT,
                                LedgerEntry.amount,
                            ),
                            else_=0,
                        )
                    )
                    - func.sum(
                        case(
                            (LedgerEntry.type == TransactionType.DEBIT, LedgerEntry.amount),
                            else_=0,
                        )
                    ),
                    0,
                )
            ).where(LedgerEntry.wallet_id == wallet_id, LedgerEntry.created_at <= as_of_date)

            result = await db.execute(query)
            balance = result.scalar_one()
            return Decimal(str(balance))

        # Re-fetch wallet to get latest denormalized balance
        wallet = await WalletService.get_wallet(db, wallet_id)
        return wallet.balance

    @staticmethod
    async def get_available_balance(db: AsyncSession, wallet_id: int) -> Decimal:
        """
        Get available balance with lock held. Uses optimized denormalized field.
        """
        # Get wallet with lock
        wallet = await WalletService.get_wallet_with_lock(db, wallet_id)

        # Check if wallet is active
        if not wallet.is_active:
            raise WalletInactiveError(
                f"Wallet {wallet_id} is {wallet.status}, cannot perform transactions"
            )

        return wallet.balance

    @staticmethod
    async def freeze_wallet(
        db: AsyncSession,
        wallet_id: int,
        reason: str,
    ) -> Wallet:
        """
        Freeze wallet (prevent new transactions).
        """
        wallet = await WalletService.get_wallet(db, wallet_id)

        wallet.status = WalletStatus.FROZEN
        wallet.closed_reason = reason
        wallet.version += 1

        await db.flush()

        return wallet

    @staticmethod
    async def close_wallet(
        db: AsyncSession,
        wallet_id: int,
        reason: str,
    ) -> Wallet:
        """
        Permanently close wallet.
        """
        wallet = await WalletService.get_wallet(db, wallet_id)

        wallet.status = WalletStatus.CLOSED
        wallet.closed_at = datetime.utcnow()
        wallet.closed_reason = reason
        wallet.version += 1

        await db.flush()

        return wallet

    @staticmethod
    async def get_vendor_wallet(db: AsyncSession, vendor_id: int) -> Wallet:
        """
        Get vendor's wallet.
        """
        result = await db.execute(
            select(Wallet).where(
                Wallet.vendor_id == vendor_id,
                Wallet.wallet_type == WalletType.VENDOR,
            )
        )
        wallet = result.scalar_one_or_none()

        if not wallet:
            raise WalletNotFoundError(f"Vendor {vendor_id} has no wallet")

        return wallet

    @staticmethod
    async def get_or_create_vendor_wallet(db: AsyncSession, vendor_id: int) -> Wallet:
        """
        Get the vendor's wallet, creating it if the vendor was set up without one
        (approval/provisioning normally create it). Only for money-in flows:
        purchases, top-ups and admin credits.
        """
        try:
            return await WalletService.get_vendor_wallet(db, vendor_id)
        except WalletNotFoundError:
            return await WalletService.create_wallet(
                db=db, wallet_type=WalletType.VENDOR, vendor_id=vendor_id
            )

    @staticmethod
    async def get_employee_wallet(db: AsyncSession, employee_id: int) -> Wallet:
        """
        Get employee's wallet.
        """
        result = await db.execute(
            select(Wallet).where(
                Wallet.employee_id == employee_id,
                Wallet.wallet_type == WalletType.EMPLOYEE,
            )
        )
        wallet = result.scalar_one_or_none()

        if not wallet:
            raise WalletNotFoundError(f"Employee {employee_id} has no wallet")

        return wallet

    @staticmethod
    async def get_or_create_employee_wallet(db: AsyncSession, employee_id: int) -> Wallet:
        """
        Get the employee's wallet, creating it under the employee's own vendor
        if onboarding skipped it. Without this, allocating to or redeeming for
        such an employee was an unhandled 500. Raises WalletNotFoundError when
        the employee profile itself does not exist.
        """
        try:
            return await WalletService.get_employee_wallet(db, employee_id)
        except WalletNotFoundError:
            profile = await db.get(EmployeeProfile, employee_id)
            if profile is None:
                raise WalletNotFoundError(f"Employee {employee_id} not found")
            return await WalletService.create_wallet(
                db=db,
                wallet_type=WalletType.EMPLOYEE,
                vendor_id=profile.vendor_id,
                employee_id=employee_id,
            )

    @staticmethod
    async def create_vouchers(
        db: AsyncSession,
        vendor_id: int,
        amount: Decimal,
        count: int,
        expiry_date: Optional[datetime] = None,
    ) -> List[Voucher]:
        """
        Create a batch of vouchers for a vendor.
        """
        import secrets
        import string

        vouchers = []
        for _ in range(count):
            # Generate a 12-character alphanumeric code
            code = "".join(
                secrets.choice(string.ascii_uppercase + string.digits)
                for _ in range(12)
            )
            # Format: BIG-XXXX-XXXX-XXXX (simplified to just 12 chars for now)
            # Ensure uniqueness (simplified for this implementation)

            voucher = Voucher(
                code=f"BIG-{code[:4]}-{code[4:8]}-{code[8:]}",
                amount=amount,
                vendor_id=vendor_id,
                expiry_date=expiry_date,
            )
            db.add(voucher)
            vouchers.append(voucher)

        await db.flush()
        return vouchers

    @staticmethod
    async def redeem_voucher(
        db: AsyncSession,
        user_id: int,
        employee_id: int,
        code: str,
    ) -> Wallet:
        """
        Redeem a voucher and credit the employee's wallet.
        """
        from app.wallets.ledger_service import LedgerService

        # 1. Find and lock voucher
        result = await db.execute(
            select(Voucher).where(Voucher.code == code).with_for_update()
        )
        voucher = result.scalar_one_or_none()

        if not voucher:
            raise ValueError("Invalid voucher code")

        if voucher.is_redeemed:
            raise ValueError("Voucher already redeemed")

        if voucher.expiry_date and voucher.expiry_date < datetime.utcnow():
            raise ValueError("Voucher expired")

        # 2. Get employee wallet
        wallet = await WalletService.get_or_create_employee_wallet(db, employee_id)

        # 3. Ensure employee belongs to the voucher's vendor
        if wallet.vendor_id != voucher.vendor_id:
            raise ValueError("Voucher not valid for this vendor")

        # 4. Create ledger entry (Credit employee)
        await LedgerService.create_ledger_entry(
            db=db,
            wallet_id=wallet.id,
            type=TransactionType.CREDIT,
            amount=voucher.amount,
            reason=TransactionReason.VOUCHER_REDEMPTION,
            reference=f"VOUCHER:{voucher.code}",
            created_by=user_id,
            idempotency_key=f"redeem_{voucher.code}_{user_id}",
            extra_data={"voucher_id": voucher.id},
        )

        # 5. Mark voucher as redeemed
        voucher.is_redeemed = True
        voucher.redeemed_by_id = user_id
        voucher.redeemed_at = datetime.utcnow()

        await db.flush()
        return wallet
    @staticmethod
    async def get_voucher_tracker_metrics(
        db: AsyncSession, vendor_id: Optional[int] = None
    ) -> dict:
        """
        Points and voucher metrics for one client (vendor_id) or, when vendor_id
        is None, across all clients (platform admin view).

        Point amounts come from the ledger on employee wallets:
          total_issued    credits from allocations and voucher redemptions
          total_redeemed  points spent on orders, net of order refunds
          remaining       current employee wallet balances
        Voucher counts are kept under total_generated / vouchers_redeemed /
        usage_rate / expiring_soon_count. (total_redeemed used to be a voucher
        count while the screens showed it as points.)
        """
        from datetime import timedelta
        from sqlalchemy import case

        def scoped(query, model):
            return query.where(model.vendor_id == vendor_id) if vendor_id is not None else query

        # --- Points, from employee wallets
        employee_wallets = scoped(
            select(Wallet.id).where(Wallet.wallet_type == WalletType.EMPLOYEE), Wallet
        ).subquery()
        issued_reasons = (
            TransactionReason.ALLOCATION_FROM_VENDOR,
            TransactionReason.VOUCHER_REDEMPTION,
        )
        totals = (
            await db.execute(
                select(
                    func.coalesce(func.sum(case(
                        (and_(LedgerEntry.type == TransactionType.CREDIT,
                              LedgerEntry.reason.in_(issued_reasons)), LedgerEntry.amount),
                        else_=0)), 0),
                    func.coalesce(func.sum(case(
                        (and_(LedgerEntry.type == TransactionType.DEBIT,
                              LedgerEntry.reason == TransactionReason.ORDER_PAYMENT), LedgerEntry.amount),
                        (and_(LedgerEntry.type == TransactionType.CREDIT,
                              LedgerEntry.reason == TransactionReason.ORDER_REFUND), -LedgerEntry.amount),
                        else_=0)), 0),
                ).where(LedgerEntry.wallet_id.in_(select(employee_wallets.c.id)))
            )
        ).one()
        total_issued, total_redeemed = Decimal(totals[0]), Decimal(totals[1])

        wallet_stats = (
            await db.execute(
                scoped(
                    select(
                        func.coalesce(func.sum(Wallet.balance), 0),
                        func.count(Wallet.id).filter(Wallet.status == WalletStatus.ACTIVE),
                    ).where(Wallet.wallet_type == WalletType.EMPLOYEE),
                    Wallet,
                )
            )
        ).one()
        remaining, active_employees = Decimal(wallet_stats[0]), int(wallet_stats[1])

        # --- Voucher counts
        total_generated = (
            await db.execute(scoped(select(func.count(Voucher.id)), Voucher))
        ).scalar() or 0
        vouchers_redeemed = (
            await db.execute(
                scoped(select(func.count(Voucher.id)).where(Voucher.is_redeemed == True), Voucher)  # noqa: E712
            )
        ).scalar() or 0
        usage_rate = (
            round((vouchers_redeemed / total_generated) * 100, 2) if total_generated else 0.0
        )
        now = datetime.utcnow()
        expiring_soon_count = (
            await db.execute(
                scoped(
                    select(func.count(Voucher.id)).where(
                        Voucher.is_redeemed == False,  # noqa: E712
                        Voucher.expiry_date >= now,
                        Voucher.expiry_date <= now + timedelta(days=7),
                    ),
                    Voucher,
                )
            )
        ).scalar() or 0

        return {
            "vendor_id": vendor_id,
            "total_issued": total_issued,
            "total_redeemed": total_redeemed,
            "remaining": remaining,
            "active_employees": active_employees,
            "total_generated": total_generated,
            "vouchers_redeemed": vouchers_redeemed,
            "usage_rate": usage_rate,
            "expiring_soon_count": expiring_soon_count,
        }
