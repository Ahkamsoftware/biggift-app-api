from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_
from datetime import datetime, timedelta
from typing import List, Dict, Any

from app.wallets.models import VoucherPurchaseRequest, Wallet
from app.profiles.models import EmployeeProfile
from app.orders.models import Order
from app.orders.enums import OrderStatus
from app.product_requests.models import ProductRequest

class VendorTaskService:
    """Service to aggregate 'To-Do' items for Vendor Admins."""

    @staticmethod
    async def get_pending_tasks(db: AsyncSession, vendor_id: int) -> List[Dict[str, Any]]:
        tasks = []

        # 1. Pending Voucher Purchase Requests
        v_res = await db.execute(
            select(func.count(VoucherPurchaseRequest.id))
            .where(
                VoucherPurchaseRequest.vendor_id == vendor_id,
                VoucherPurchaseRequest.status == "pending"
            )
        )
        purchase_count = v_res.scalar() or 0
        if purchase_count > 0:
            tasks.append({
                "id": "pending_vouchers",
                "type": "ACTION_REQUIRED",
                "title": f"{purchase_count} Point Purchase Requests",
                "description": "Approve or reject pending point purchase requests to credit your wallet.",
                "priority": "high",
                "link": "/vendor/wallet/requests"
            })

        # 2. Stale Employee Invitations (> 7 days)
        week_ago = datetime.utcnow() - timedelta(days=7)
        e_res = await db.execute(
            select(func.count(EmployeeProfile.id))
            .where(
                EmployeeProfile.vendor_id == vendor_id,
                # We assume status='invited' or similar exists, or use a join with User
                # For this logic, let's check a generic 'is_active' or similar if known
            )
        )
        # Note: Need to verify EmployeeProfile fields for 'pending' state
        # For now, let's stick to known models.

        # 3. Orders lacking tracking (processing for > 3 days)
        three_days_ago = datetime.utcnow() - timedelta(days=3)
        o_res = await db.execute(
            select(func.count(Order.id))
            .where(
                Order.vendor_id == vendor_id,
                Order.status == OrderStatus.PROCESSING,
                Order.created_at < three_days_ago
            )
        )
        stale_orders = o_res.scalar() or 0
        if stale_orders > 0:
            tasks.append({
                "id": "stale_orders",
                "type": "OPERATIONAL",
                "title": f"{stale_orders} Delayed Shipments",
                "description": "These orders have been in processing for more than 3 days. Please update tracking numbers.",
                "priority": "medium",
                "link": "/vendor/orders?status=processing"
            })

        # 4. Low Wallet Balance Alert
        # Check against a default threshold of 100 for now, v4 will add vendor-specific threshold
        wallet_res = await db.execute(
            select(Wallet.balance)
            .where(
                Wallet.vendor_id == vendor_id,
                Wallet.wallet_type == "vendor"
            )
        )
        balance = wallet_res.scalar() or 0
        if balance < 100:
            tasks.append({
                "id": "low_balance",
                "type": "CRITICAL",
                "title": "Low Wallet Balance",
                "description": f"Your current balance ({balance}) is below the $100 threshold. Employees may not be able to redeem vouchers.",
                "priority": "high",
                "link": "/vendor/wallet/topup"
            })

        # 5. Pending Product Requests (Curated requests)
        p_res = await db.execute(
            select(func.count(ProductRequest.id))
            .where(
                ProductRequest.vendor_id == vendor_id,
                ProductRequest.status == "pending"
            )
        )
        pending_products = p_res.scalar() or 0
        if pending_products > 0:
            tasks.append({
                "id": "pending_product_requests",
                "type": "ACTION_REQUIRED",
                "title": f"{pending_products} Product Requests",
                "description": "Products waiting for your feedback or configuration.",
                "priority": "medium",
                "link": "/vendor/products/requests"
            })

        return tasks

vendor_task_service = VendorTaskService()
