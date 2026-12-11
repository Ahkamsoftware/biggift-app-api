from app.core.celery_app import celery_app
from app.core.db import get_session
from sqlalchemy import select, func, and_
from app.vendors.models import Vendor, VendorCuration
from app.wallets.models import Wallet, Voucher
from app.wallets.enums import WalletType
from app.products.models import Product, ProductVariant, ProductStock
from app.notifications.service import notification_service
import asyncio
import logging
from datetime import datetime, timedelta

logger = logging.getLogger(__name__)

def run_async(coro):
    """Helper to run async code in sync Celery task."""
    import asyncio
    from app.core.db import engine
    
    async def _wrap():
        try:
            return await coro
        finally:
            await engine.dispose()

    try:
        loop = asyncio.get_event_loop()
    except RuntimeError:
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        
    if loop.is_closed():
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
        
    return loop.run_until_complete(_wrap())

@celery_app.task(name="app.tasks.alert_tasks.check_vendor_thresholds_task")
def check_vendor_thresholds_task():
    """Background task to check all vendors for low wallet balance."""
    return run_async(_check_thresholds_internal())

async def _check_thresholds_internal():
    async for db in get_session():
        # Get all active vendors with their wallets
        result = await db.execute(
            select(Vendor, Wallet.balance)
            .join(Wallet, Vendor.id == Wallet.vendor_id)
            .where(
                Vendor.status == "ACTIVE",
                Wallet.wallet_type == WalletType.VENDOR
            )
        )
        
        vendors_data = result.all()
        for vendor, balance in vendors_data:
            if balance < vendor.wallet_threshold_limit:
                logger.info(f"Low Balance: {vendor.company_name} (ID: {vendor.id}) - {balance} < {vendor.wallet_threshold_limit}")
                
                if vendor.contact_email:
                    await notification_service.send_notification(
                        db=db,
                        to=vendor.contact_email,
                        subject=f"CRITICAL: Low Wallet Balance Alert - {vendor.company_name}",
                        content=f"Your BigWish wallet balance is currently {balance}, which is below your alert threshold of {vendor.wallet_threshold_limit}."
                    )
        break

@celery_app.task(name="app.tasks.alert_tasks.check_expiring_vouchers_task")
def check_expiring_vouchers_task():
    """Logic to check for vouchers expiring in 48 hours."""
    return run_async(_check_expiring_vouchers_internal())

async def _check_expiring_vouchers_internal():
    async for db in get_session():
        now = datetime.utcnow()
        threshold_48h = now + timedelta(hours=48)
        
        # Find non-redeemed vouchers expiring soon
        result = await db.execute(
            select(Vendor, func.count(Voucher.id), func.sum(Voucher.amount))
            .join(Voucher, Vendor.id == Voucher.vendor_id)
            .where(
                Voucher.is_redeemed == False,
                Voucher.expiry_date >= now,
                Voucher.expiry_date <= threshold_48h
            )
            .group_by(Vendor.id, Vendor.company_name, Vendor.contact_email) # More group by fields for safety
        )
        
        for vendor, count, total_amount in result.all():
            logger.info(f"Expiring Vouchers: {vendor.company_name} - {count} vouchers totaling {total_amount}")
            
            if vendor.contact_email:
                await notification_service.send_notification(
                    db=db,
                    to=vendor.contact_email,
                    subject=f"ALERT: Vouchers Expiring Soon - {vendor.company_name}",
                    content=f"You have {count} vouchers (totaling {total_amount}) that will expire within the next 48 hours. Please encourage your employees to redeem them soon."
                )
        break

@celery_app.task(name="app.tasks.alert_tasks.check_low_stock_task")
def check_low_stock_task():
    """Identify product variants with stock below vendor threshold."""
    return run_async(_check_low_stock_internal())

async def _check_low_stock_internal():
    async for db in get_session():
        # Join variants and stock records
        result = await db.execute(
            select(Vendor, Product.name, ProductVariant.sku, ProductStock.quantity)
            # Products are platform-owned; alert each client about its curated set.
            .join(VendorCuration, VendorCuration.vendor_id == Vendor.id)
            .join(Product, Product.id == VendorCuration.product_id)
            .join(ProductVariant, Product.id == ProductVariant.product_id)
            .join(ProductStock, ProductVariant.id == ProductStock.variant_id)
            .where(
                Vendor.low_stock_notification == True,
                ProductStock.quantity < Vendor.low_stock_threshold
            )
            .order_by(Vendor.id, ProductStock.quantity.asc())
        )
        
        # Group by vendor to send one consolidated email
        vendor_alerts = {}
        for vendor, p_name, sku, qty in result.all():
            if vendor.id not in vendor_alerts:
                vendor_alerts[vendor.id] = {"vendor": vendor, "items": []}
            vendor_alerts[vendor.id]["items"].append(f"{p_name} ({sku}) - Qty: {qty}")
            
        for v_id, data in vendor_alerts.items():
            vendor = data["vendor"]
            items_list = "\n".join(data["items"])
            logger.info(f"Low Stock: {vendor.company_name} - {len(data['items'])} items below threshold")
            
            if vendor.contact_email:
                await notification_service.send_notification(
                    db=db,
                    to=vendor.contact_email,
                    subject=f"ALERT: Low Stock Notification - {vendor.company_name}",
                    content=f"The following products in your catalog are below your low stock threshold of {vendor.low_stock_threshold}:\n\n{items_list}\n\nPlease check your inventory management dashboard."
                )
        break
