"""
Seed Script: Wallets and Ledger Entries for Testing
Compatible with PostgreSQL and SQLAlchemy.
"""

import asyncio
import sys
from pathlib import Path
from decimal import Decimal
import uuid

# Add project root to path
sys.path.insert(0, str(Path(__file__).parent.parent))

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from app.core.db import AsyncSessionLocal
from app.users.models import User
from app.vendors.models import Vendor
from app.profiles.models import EmployeeProfile, VendorProfile
from app.wallets.models import Wallet
from app.wallets.ledger import LedgerEntry
from app.wallets.enums import WalletType, WalletStatus, TransactionType, TransactionReason


async def seed_wallets(db: AsyncSession):
    print("🌱 Seeding test wallets and ledger entries...")

    # 1. Find Acme Vendor
    result = await db.execute(select(Vendor).where(Vendor.company_name == "Acme Gifts Corporation"))
    vendor = result.scalar_one_or_none()
    if not vendor:
        print("❌ Acme Vendor not found. Please run seed_profiles first.")
        return

    # 2. Find Acme Admin & Employee
    result = await db.execute(select(User).where(User.email == "vendor@acmegifts.com"))
    vendor_admin = result.scalar_one_or_none()
    
    result = await db.execute(select(User).where(User.email == "john.doe@acmegifts.com"))
    vendor_employee = result.scalar_one_or_none()

    if not vendor_admin or not vendor_employee:
        print("❌ Vendor Admin or Employee not found. Please run seed_profiles first.")
        return

    # 3. Find Employee Profile
    result = await db.execute(select(EmployeeProfile).where(EmployeeProfile.user_id == vendor_employee.id))
    employee_profile = result.scalar_one_or_none()
    if not employee_profile:
        print("❌ Employee Profile not found.")
        return

    # 4. Create Vendor Wallet
    print(f"   Creating wallet for Vendor: {vendor.company_name}...")
    result = await db.execute(
        select(Wallet).where(
            Wallet.vendor_id == vendor.id, 
            Wallet.wallet_type == WalletType.VENDOR
        )
    )
    vendor_wallet = result.scalar_one_or_none()
    if not vendor_wallet:
        vendor_wallet = Wallet(
            wallet_type=WalletType.VENDOR,
            vendor_id=vendor.id,
            status=WalletStatus.ACTIVE,
            balance=Decimal("10000.00") # Initial seeded balance
        )
        db.add(vendor_wallet)
        await db.flush()
        
        # Add initial ledger entry for the balance
        ledger = LedgerEntry(
            wallet_id=vendor_wallet.id,
            vendor_id=vendor.id,
            type=TransactionType.CREDIT,
            amount=Decimal("10000.00"),
            reason=TransactionReason.VOUCHER_PURCHASE,
            reference="SEED_INITIAL_LOAD",
            idempotency_key=f"seed_vendor_wallet_{vendor.id}",
            created_by=vendor_admin.id
        )
        db.add(ledger)
        print(f"   ✅ Created Vendor Wallet (ID: {vendor_wallet.id}) with 10,000 pts")
    else:
        print(f"   ⚠️  Vendor Wallet already exists (ID: {vendor_wallet.id})")

    # 5. Create Employee Wallet
    print(f"   Creating wallet for Employee: {employee_profile.full_name}...")
    result = await db.execute(
        select(Wallet).where(
            Wallet.employee_id == employee_profile.id, 
            Wallet.wallet_type == WalletType.EMPLOYEE
        )
    )
    employee_wallet = result.scalar_one_or_none()
    if not employee_wallet:
        employee_wallet = Wallet(
            wallet_type=WalletType.EMPLOYEE,
            vendor_id=vendor.id,
            employee_id=employee_profile.id,
            status=WalletStatus.ACTIVE,
            balance=Decimal("500.00")
        )
        db.add(employee_wallet)
        await db.flush()

        # Add initial ledger entry
        ledger = LedgerEntry(
            wallet_id=employee_wallet.id,
            vendor_id=vendor.id,
            type=TransactionType.CREDIT,
            amount=Decimal("500.00"),
            reason=TransactionReason.ALLOCATION_FROM_VENDOR,
            reference="SEED_INITIAL_ALLOCATION",
            idempotency_key=f"seed_employee_wallet_{employee_profile.id}",
            created_by=vendor_admin.id
        )
        db.add(ledger)
        print(f"   ✅ Created Employee Wallet (ID: {employee_wallet.id}) with 500 pts")
    else:
        print(f"   ⚠️  Employee Wallet already exists (ID: {employee_wallet.id})")

    await db.commit()
    print("\n✨ Wallet seeding completed successfully!")


async def main():
    print("=" * 60)
    print("Seeding Test Wallets & Ledger")
    print("=" * 60)
    
    from app.core.db import AsyncSessionLocal
    
    async with AsyncSessionLocal() as session:
        try:
            await seed_wallets(session)
            print("\n✓ Wallets seeding completed successfully!")
        except Exception as e:
            print(f"\n✗ Error: {e}")
            await session.rollback()
            raise


if __name__ == "__main__":
    if sys.platform == "win32":
        asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())
    asyncio.run(main())
