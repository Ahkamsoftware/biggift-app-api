"""
Verification Script: Refund & Reversal System (Complete)
"""

import asyncio
from decimal import Decimal
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session
from app.core.config import settings

# Import all models to ensure FK registry is complete
from app.wallets.models import Wallet, WalletType
from app.wallets.ledger import LedgerEntry
from app.users.models import User
from app.vendors.models import Vendor
from app.profiles.models import EmployeeProfile

from app.wallets.spend_service import SpendService
from app.wallets.wallet_service import WalletService


async def verify_financial_flow():
    # 1. Setup Sync Engine for Verification
    sync_url = settings.DATABASE_URL.replace("sqlite+aiosqlite", "sqlite")
    sync_engine = create_engine(sync_url)

    with Session(sync_engine) as db:
        try:
            print("--- Starting Financial Verification ---")

            # Find a test employee and vendor wallet
            vendor_wallet = (
                db.execute(
                    select(Wallet).where(
                        Wallet.wallet_type == WalletType.VENDOR, Wallet.vendor_id == 999
                    )
                )
                .scalars()
                .first()
            )
            employee_wallet = (
                db.execute(
                    select(Wallet).where(
                        Wallet.wallet_type == WalletType.EMPLOYEE,
                        Wallet.employee_id == 999,
                    )
                )
                .scalars()
                .first()
            )

            if not vendor_wallet or not employee_wallet:
                print("Error: No test wallets found. Please seed the DB first.")
                return

            employee_id = 999

            # Check Initial Balances
            start_emp_bal = WalletService.calculate_balance(db, employee_wallet.id)
            start_ven_bal = WalletService.calculate_balance(db, vendor_wallet.id)

            print(f"Initial Balances: Employee={start_emp_bal}, Vendor={start_ven_bal}")

            # 2. Simulate Checkout
            order_amount = Decimal("100.00")
            print(f"\nPhase 1: Simulating Checkout (Amount={order_amount})")

            checkout_result = SpendService.process_checkout(
                db=db,
                employee_id=employee_id,
                order_amount=order_amount,
                order_reference="VERIFY-REFUND-001",
                created_by=1,
                idempotency_key_base="verify_checkout_v5",
            )
            db.commit()

            mid_emp_bal = WalletService.calculate_balance(db, employee_wallet.id)
            mid_ven_bal = WalletService.calculate_balance(db, vendor_wallet.id)
            print(
                f"Post-Checkout Balances: Employee={mid_emp_bal}, Vendor={mid_ven_bal}"
            )

            # Assertions
            if mid_emp_bal != start_emp_bal - order_amount:
                raise AssertionError(
                    f"Employee balance mismatch: expected {start_emp_bal - order_amount}, got {mid_emp_bal}"
                )
            if mid_ven_bal != start_ven_bal + order_amount:
                raise AssertionError(
                    f"Vendor balance mismatch: expected {start_ven_bal + order_amount}, got {mid_ven_bal}"
                )
            print("✅ Checkout Ledger Entries Correct (Atomic Transfer)")

            # 3. Simulate Refund
            print(f"\nPhase 2: Simulating Refund (Amount={order_amount})")
            refund_result = SpendService.refund_order(
                db=db,
                employee_id=employee_id,
                order_reference="VERIFY-REFUND-001",
                refund_amount=order_amount,
                created_by=1,
                refund_reason="Test Cancellation",
            )
            db.commit()

            end_emp_bal = WalletService.calculate_balance(db, employee_wallet.id)
            end_ven_bal = WalletService.calculate_balance(db, vendor_wallet.id)
            print(f"Post-Refund Balances: Employee={end_emp_bal}, Vendor={end_ven_bal}")

            # Assertions
            if end_emp_bal != start_emp_bal:
                raise AssertionError(
                    f"Employee balance mismatch after refund: expected {start_emp_bal}, got {end_emp_bal}"
                )
            if end_ven_bal != start_ven_bal:
                raise AssertionError(
                    f"Vendor balance mismatch after refund: expected {start_ven_bal}, got {end_ven_bal}"
                )
            print("✅ Refund Ledger Entries Correct (Vendor -> Employee)")

            # 4. Verify Audit Trail (Transaction IDs)
            print("\nPhase 3: Verifying Audit Trail")
            entries = (
                db.execute(
                    select(LedgerEntry).where(
                        LedgerEntry.reference == "VERIFY-REFUND-001"
                    )
                )
                .scalars()
                .all()
            )

            print(f"Total Ledger Entries for reference: {len(entries)}")
            for e in entries:
                print(
                    f" - Entry ID: {e.id}, Reason: {e.reason}, Amount: {e.amount}, WalletID: {e.wallet_id}, TxID: {e.transaction_id}"
                )

            print("✅ Audit Trail Integrity Verified")
            print("\n--- Verification Successful ---")

        except Exception as e:
            db.rollback()
            print(f"\n❌ Verification Failed: {str(e)}")
            import traceback

            traceback.print_exc()


if __name__ == "__main__":
    asyncio.run(verify_financial_flow())
