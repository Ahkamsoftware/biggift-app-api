import asyncio
import sys
import os
from decimal import Decimal
from sqlalchemy import select, func

# Setup path to import app
sys.path.append(os.getcwd())

from app.core.db import AsyncSessionLocal
from app.vendors.models import Vendor, VendorStatus
from app.vendors.brandstore_service import BrandStoreService
from app.orders.models import Order
from app.wallets.models import Voucher

async def verify():
    # Use AsyncSession from get_session or similar
    from app.core.db import AsyncSessionLocal
    async with AsyncSessionLocal() as db:
        print("--- Verifying Brand Store Module ---")
        
        # 1. Total Count
        res = await db.execute(select(func.count(Vendor.id)))
        total_vendors = res.scalar()
        print(f"Total vendors in DB: {total_vendors}")
        
        # 2. Test Pending List
        print("\nTesting Pending List (tab='pending'):")
        total, items = await BrandStoreService.get_brand_store_list(db, tab="pending")
        print(f"Total Pending: {total}")
        for item in items:
            print(f"- {item.company_name} (Status: {item.status})")
            
        # 3. Test Active List
        print("\nTesting Active List (tab='active'):")
        total, items = await BrandStoreService.get_brand_store_list(db, tab="active")
        print(f"Total Active: {total}")
        for item in items:
            print(f"- {item.company_name} (ID: {item.id}, Status: {item.status})")
            print(f"  Metrics -> Orders: {item.metrics.orders}, Vouchers: {item.metrics.voucher_usage.usage_percentage}%")

if __name__ == "__main__":
    asyncio.run(verify())
