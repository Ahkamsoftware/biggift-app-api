
import asyncio
import logging
import sys
import os

# Add project root to sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from sqlalchemy import select
from app.core.db import AsyncSessionLocal
from app.notifications.models import NotificationLog
from app.notifications.enums import NotificationStatus

# Import all models to ensure SQLAlchemy mapper registry is populated
from app.users.models import User
from app.auth.models import RefreshToken, OTP, JWTBlacklist
from app.rbac.models import Role, RolePermission, Permission, UserRole
from app.profiles.models import AdminProfile, VendorProfile, EmployeeProfile, UserProfile, Address
from app.vendors.models import Vendor, VendorCuration
from app.wallets.models import Wallet, Voucher
from app.orders.models import Order, OrderItem
from app.disputes.models import OrderDispute, DisputeEvidence, DisputeEvent
from app.products.models import Product, Category, Subcategory
from app.themes.models import Theme, ThemeProduct
from app.customizations.models import Customization, VisualProof, BrandingArea
from app.cms.models import Content, Media

from app.tasks.notification_tasks import process_notification_logic

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

async def process_all_pending():
    """Manually trigger processing for all PENDING or QUEUED notifications."""
    print("\n🚀 Starting Manual Email Queue Processor...\n")
    
    async with AsyncSessionLocal() as db:
        # Find all pending or queued notifications
        stmt = select(NotificationLog).where(
            NotificationLog.status.in_([NotificationStatus.PENDING, NotificationStatus.QUEUED])
        )
        result = await db.execute(stmt)
        pending_logs = result.scalars().all()
        
        if not pending_logs:
            print("✅ No PENDING or QUEUED notifications found in queue.")
            return

        print(f"📦 Found {len(pending_logs)} notifications to process. Processing now...")
        
        for log in pending_logs:
            print(f"📧 Processing Log ID: {log.id} | To: {log.recipient} | Subject: {log.subject}")
            
            try:
                # Call the async logic directly
                success = await process_notification_logic(log.id)
                if success:
                    print(f"✅ Successfully processed Log ID: {log.id}")
                else:
                    print(f"❌ Failed to process Log ID: {log.id}: Check logs for details")
            except Exception as e:
                print(f"❌ Exception processing Log ID: {log.id}: {str(e)}")

    print("\n✨ Queue processing complete.\n")

if __name__ == "__main__":
    asyncio.run(process_all_pending())
