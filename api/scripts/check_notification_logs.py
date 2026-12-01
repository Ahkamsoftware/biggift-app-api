import asyncio
import sys
import os
from sqlalchemy import select, desc

# Add the project root to sys.path
sys.path.insert(0, os.getcwd())
from app.core.db import AsyncSessionLocal
from app.notifications.models import NotificationLog

# Import all models to ensure SQLAlchemy mappers are initialized
from app.users.models import User
from app.auth.models import RefreshToken, OTP, JWTBlacklist
from app.rbac.models import Role, Permission, RolePermission, UserRole
from app.profiles.models import AdminProfile, VendorProfile, EmployeeProfile, UserProfile, Address
from app.vendors.models import Vendor, VendorCuration
from app.core.models import SystemSetting
from app.notifications.models import NotificationLog
from app.wallets.models import Wallet, Voucher, VoucherPurchaseRequest
from app.orders.models import (
    Order, OrderItem, OrderPaymentRefund, OrderStateHistory, 
    OrderReturnRequest, OrderDeliveryExtension, WebhookLog, BulkOrderFulfillmentBatch
)
from app.products.models import (
    Product, Category, Subcategory, ProductVariant, ProductStock,
    StockReservation, CatalogLead, UrlRedirect, ProductVersion,
    ProductImage, ProductBrandingArea, ProductReview, StockLog
)
from app.disputes.models import OrderDispute, DisputeEvidence, DisputeEvent
from app.themes.models import Theme, ThemeProduct, ThemeStateHistory, Kit, KitItem
from app.customizations.models import Customization, CustomizationApproval, CustomizationAuditLog

async def check_logs():
    """
    Checks the notification logs for recent activity.
    """
    print("📋 Checking Recent Notification Logs...")
    
    async with AsyncSessionLocal() as db:
        try:
            # Query last 10 logs
            stmt = select(NotificationLog).order_by(desc(NotificationLog.created_at)).limit(10)
            result = await db.execute(stmt)
            logs = result.scalars().all()
            
            if not logs:
                print("📭 No notification logs found in the database.")
            else:
                print(f"最近 {len(logs)} 条通知记录:")
                print("-" * 80)
                for log in logs:
                    status_emoji = "✅" if log.status == "sent" else "❌" if log.status == "failed" else "⏳"
                    print(f"{status_emoji} [{log.created_at}] To: {log.recipient}")
                    print(f"   Subject: {log.subject}")
                    print(f"   Status: {log.status}")
                    if log.error_message:
                        print(f"   Error: {log.error_message}")
                    print("-" * 80)
                    
        except Exception as e:
            print(f"❌ Failed to query logs: {str(e)}")

if __name__ == "__main__":
    asyncio.run(check_logs())
