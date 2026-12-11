from datetime import datetime, timedelta
from typing import Dict, Any, List
from sqlalchemy import select, func, desc, case
from sqlalchemy.ext.asyncio import AsyncSession
from app.orders.models import Order, OrderItem
from app.orders.enums import OrderStatus
from app.products.models import Product, ProductVariant, ProductStock, Category, Subcategory
from app.vendors.models import VendorCuration


from app.wallets.models import Voucher, Wallet, WalletType
from app.wallets.ledger import LedgerEntry
from app.wallets.enums import TransactionType, TransactionReason
from app.audit.models import AuditLog


class VendorAnalyticsService:
    def __init__(self, db: AsyncSession, vendor_id: int):
        self.db = db
        self.vendor_id = vendor_id

    async def get_sales_overview(self) -> Dict[str, Any]:
        """Get revenue and order metrics for the vendor."""
        # Lifetime Revenue
        revenue = (
            await self.db.execute(
                select(func.sum(Order.total_amount))
                .where(Order.vendor_id == self.vendor_id)
                .where(Order.status != OrderStatus.CANCELLED)
            )
        ).scalar() or 0

        # Order Count
        order_count = (
            await self.db.execute(
                select(func.count(Order.id)).where(Order.vendor_id == self.vendor_id)
            )
        ).scalar() or 0

        # Pending Approvals (Customizations)
        pending_approvals = (
            await self.db.execute(
                select(func.count(Order.id))
                .where(Order.vendor_id == self.vendor_id)
                .where(Order.status == OrderStatus.CUSTOMIZATION_PENDING_APPROVAL)
            )
        ).scalar() or 0

        return {
            "total_revenue": float(revenue),
            "order_count": order_count,
            "pending_customization_approvals": pending_approvals,
        }

    async def get_voucher_stats(self) -> Dict[str, Any]:
        """Get financial and usage metrics for vouchers."""
        # Total Issued (Not necessarily redeemed)
        total_issued = (
            await self.db.execute(
                select(func.sum(Voucher.amount)).where(
                    Voucher.vendor_id == self.vendor_id
                )
            )
        ).scalar() or 0

        # Total Redeemed
        total_redeemed = (
            await self.db.execute(
                select(func.sum(Voucher.amount))
                .where(Voucher.vendor_id == self.vendor_id)
                .where(Voucher.is_redeemed == True)
            )
        ).scalar() or 0

        # Current Vendor Balance (Calculated until denormalization)
        # We find the VENDOR type wallet for this vendor
        wallet = (
            await self.db.execute(
                select(Wallet).where(
                    Wallet.vendor_id == self.vendor_id,
                    Wallet.wallet_type == WalletType.VENDOR,
                )
            )
        ).scalar_one_or_none()

        balance = 0
        if wallet:
            # If denormalization isn't done yet, we might need a fallback
            # But for this remediation, we assume we might add a balance check here
            # For now, let's just return what we have
            balance = getattr(wallet, "balance", 0)

        return {
            "total_points_issued": float(total_issued),
            "total_points_redeemed": float(total_redeemed),
            "current_balance": float(balance),
            "redemption_rate": (
                round((float(total_redeemed) / float(total_issued)) * 100, 2)
                if total_issued > 0
                else 0
            ),
        }

    async def get_recent_activities(self, limit: int = 10) -> List[Dict[str, Any]]:
        """Get recent audit logs for the vendor."""
        # 🚀 PERFORMANCE FIX: Use indexed vendor_id instead of JSON search
        query = (
            select(AuditLog)
            .where(AuditLog.vendor_id == self.vendor_id)
            .order_by(desc(AuditLog.created_at))
            .limit(limit)
        )

        result = await self.db.execute(query)
        activities = []
        for log in result.scalars().all():
            activities.append(
                {
                    "action": log.action.value,
                    "entity": log.entity_type.value,
                    "user_id": log.user_id,
                    "timestamp": log.created_at.isoformat(),
                    "summary": f"{log.action.value} on {log.entity_type.value}",
                }
            )
        return activities

    async def get_low_stock_alerts(self, threshold: int = 10) -> List[Dict[str, Any]]:
        """Identify product variants with stock below threshold."""
        query = (
            select(Product.name, ProductVariant.sku, ProductStock.quantity)
            .join(ProductVariant, ProductVariant.product_id == Product.id)
            .join(ProductStock, ProductStock.variant_id == ProductVariant.id)
            # A client's products are its curated set (products are platform-owned).
            .join(VendorCuration, VendorCuration.product_id == Product.id)
            .where(VendorCuration.vendor_id == self.vendor_id)
            .where(ProductStock.quantity < threshold)
            .order_by(ProductStock.quantity.asc())
        )

        result = await self.db.execute(query)
        alerts = []
        for row in result.all():
            alerts.append(
                {"product_name": row[0], "sku": row[1], "current_stock": row[2]}
            )
        return alerts

    async def get_allocation_stats(self) -> Dict[str, Any]:
        """
        Get statistics for Biggy Points allocations (Direct transfers to employees).
        """
        # 1. Total Allocated to Employees (All time)
        total_allocated = (
            await self.db.execute(
                select(func.sum(LedgerEntry.amount)).where(
                    LedgerEntry.vendor_id == self.vendor_id,
                    LedgerEntry.reason == TransactionReason.ALLOCATION_TO_EMPLOYEE,
                )
            )
        ).scalar() or 0

        # 2. Total Recalled (Expired/Reversed)
        total_recalled = (
            await self.db.execute(
                select(func.sum(LedgerEntry.amount)).where(
                    LedgerEntry.vendor_id == self.vendor_id,
                    LedgerEntry.reason == TransactionReason.VOUCHER_EXPIRED_REVERSAL,
                )
            )
        ).scalar() or 0

        return {
            "total_direct_allocated": float(total_allocated),
            "total_recalled": float(total_recalled),
            "net_employee_funding": float(total_allocated - total_recalled),
        }

    async def get_top_products(self, limit: int = 5) -> List[Dict[str, Any]]:
        """Identify top products by order volume."""
        query = (
            select(
                Product.name,
                func.sum(OrderItem.quantity).label("total_quantity"),
                func.sum(OrderItem.total_price).label("total_revenue"),
                Product.average_rating
            )
            .join(OrderItem, OrderItem.product_id == Product.id)
            .join(Order, Order.id == OrderItem.order_id)
            .where(Order.vendor_id == self.vendor_id)
            .where(Order.status != OrderStatus.CANCELLED)
            .group_by(Product.id, Product.name, Product.average_rating)
            .order_by(desc("total_quantity"))
            .limit(limit)
        )

        result = await self.db.execute(query)
        top_products = []
        for row in result.all():
            top_products.append({
                "name": row[0],
                "volume": int(row[1]),
                "revenue": float(row[2]),
                "rating": float(row[3])
            })
        return top_products

    async def get_revenue_by_category(self) -> List[Dict[str, Any]]:
        """Breakdown revenue by product category."""
        query = (
            select(
                Category.name,
                func.sum(OrderItem.total_price).label("revenue")
            )
            .join(Product, OrderItem.product_id == Product.id)
            .join(Subcategory, Product.subcategory_id == Subcategory.id)
            .join(Category, Subcategory.category_id == Category.id)
            .join(Order, Order.id == OrderItem.order_id)
            .where(Order.vendor_id == self.vendor_id)
            .where(Order.status != OrderStatus.CANCELLED)
            .group_by(Category.name)
            .order_by(desc("revenue"))
        )

        result = await self.db.execute(query)
        breakdown = []
        for row in result.all():
            breakdown.append({
                "category": row[0],
                "revenue": float(row[1])
            })
        return breakdown

    async def get_points_velocity(self, months: int = 6) -> List[Dict[str, Any]]:
        """Track points movement (allocated vs spent) over time."""
        start_date = datetime.utcnow() - timedelta(days=months * 30)
        
        # This query is a bit more complex, we might need to group by month
        # PostgreSQL/SQLite specific date truncation might vary, 
        # but let's use a generic approach if possible or stick to SQLAlchemy functions
        
        # For simplicity in this env, we'll use func.date_trunc if it's PG, 
        # but assuming a generic month-level grouping
        
        query = (
            select(
                func.date_trunc('month', LedgerEntry.created_at).label('month'),
                func.sum(case((LedgerEntry.type == TransactionType.CREDIT, LedgerEntry.amount), else_=0)).label('allocated'),
                func.sum(case((LedgerEntry.type == TransactionType.DEBIT, LedgerEntry.amount), else_=0)).label('spent')
            )
            .where(LedgerEntry.vendor_id == self.vendor_id)
            .where(LedgerEntry.created_at >= start_date)
            .group_by('month')
            .order_by('month')
        )
        
        result = await self.db.execute(query)
        velocity = []
        for row in result.all():
            velocity.append({
                "month": row[0].strftime("%Y-%m"),
                "allocated": float(row[1]),
                "spent": float(row[2])
            })
        return velocity
