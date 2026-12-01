import asyncio
import os
import sys
from sqlalchemy import select

# Add the project root to sys.path
sys.path.insert(0, os.getcwd())

from app.core.db import AsyncSessionLocal
from app.vendors.models import Vendor, VendorStatus
from app.notifications.models import NotificationLog

async def debug_vendor_approval(vendor_id: int):
    async with AsyncSessionLocal() as db:
        # Check Vendor Status
        result = await db.execute(select(Vendor).where(Vendor.id == vendor_id))
        vendor = result.scalar_one_or_none()
        
        if not vendor:
            print(f"❌ Vendor {vendor_id} not found.")
            return

        print(f"🏢 Vendor: {vendor.company_name}")
        print(f"   ID: {vendor.id}")
        print(f"   Status: {vendor.status}")
        
        # Check Admin User
        from app.profiles.models import VendorProfile
        from app.users.models import User
        
        result = await db.execute(
            select(User).join(VendorProfile).where(
                VendorProfile.vendor_id == vendor_id,
                VendorProfile.is_primary_admin == True
            )
        )
        admin_user = result.scalar_one_or_none()
        
        if admin_user:
            email = admin_user.email
            print(f"📧 Admin Email: {email}")
            
            # Check Notifications
            from app.notifications.models import NotificationLog
            result = await db.execute(
                select(NotificationLog).where(NotificationLog.recipient == email).order_by(NotificationLog.created_at.desc())
            )
            logs = result.scalars().all()
            if logs:
                print(f"📜 Notifications for {email}:")
                for log in logs:
                    print(f"   - [{log.created_at}] Subject: {log.subject}, Status: {log.status}")
            else:
                print(f"📭 No notifications found for {email} in NotificationLog.")
        else:
            print("❓ No primary admin user found for this vendor.")

if __name__ == "__main__":
    vendor_id = 3
    if len(sys.argv) > 1:
        vendor_id = int(sys.argv[2])
    asyncio.run(debug_vendor_approval(vendor_id))
