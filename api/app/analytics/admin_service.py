"""
Admin Analytics Service
Provides real-time aggregation for the Admin Dashboard.
"""

import logging
from datetime import datetime, date, timedelta
from typing import Dict, Any, List, Optional
from sqlalchemy import select, func, and_, desc
from sqlalchemy.ext.asyncio import AsyncSession

from app.analytics.metrics_models import MetricsDaily, MetricsMonthly
from app.users.models import User
from app.products.models import Product
from app.vendors.models import Vendor
from app.orders.models import Order, OrderItem
from app.orders.enums import OrderStatus
from app.cms.models import Content
from app.cms.enums import ContentStatus
from app.disputes.models import OrderDispute
from app.disputes.enums import DisputeStatus
from app.products.enums import ProductStatus
from app.wallets.ledger import LedgerEntry
from app.wallets.enums import TransactionReason, TransactionType
from decimal import Decimal
from app.audit.models import AuditLog

logger = logging.getLogger(__name__)


class AdminAnalyticsService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_realtime_stats(self) -> Dict[str, Any]:
        """
        Get platform statistics for the Admin Dashboard.
        Uses cached metrics for intensive counts, real-time for small-scale identity.
        """
        today = date.today()

        # 1. Total Users (Cached)
        users_metric = (
            await self.db.execute(
                select(MetricsDaily.metric_data).where(
                    and_(
                        MetricsDaily.metric_type == "user_active_30d",
                        MetricsDaily.metric_date == today,
                    )
                )
            )
        ).scalar()
        active_users = users_metric.get("count", 0) if users_metric else 0

        # if not cached, fallback to raw (for small sets) or default to 0
        if active_users == 0:
            active_users = (
                await self.db.execute(select(func.count(User.id)))
            ).scalar() or 0

        # 2. Active Products (Cached)
        products_metric = (
            await self.db.execute(
                select(MetricsDaily.metric_data).where(
                    and_(
                        MetricsDaily.metric_type == "product_active_count",
                        MetricsDaily.metric_date == today,
                        MetricsDaily.tenant_id.is_(None),  # platform-wide row
                    )
                )
            )
        ).scalar()
        if products_metric:
            active_products = products_metric.get("count", 0)
        else:
            # Metric not aggregated yet today: count live, like the other fallbacks.
            active_products = (
                await self.db.execute(
                    select(func.count(Product.id)).where(
                        Product.status == ProductStatus.PUBLISHED
                    )
                )
            ).scalar() or 0

        # 3. Brand Store Count
        vendor_count = (
            await self.db.execute(select(func.count(Vendor.id)))
        ).scalar() or 0

        # 4. Today's Revenue (Cached with Fallback)
        rev_metric = (
            await self.db.execute(
                select(MetricsDaily.metric_data).where(
                    and_(
                        MetricsDaily.metric_type == "order_revenue",
                        MetricsDaily.metric_date == today,
                    )
                )
            )
        ).scalar()
        today_revenue = rev_metric.get("total", 0) if rev_metric else 0

        # 🚀 Morning Fallback: If 0, query raw orders for today
        if today_revenue == 0:
            today_start = datetime.combine(today, datetime.min.time())
            today_revenue = (
                await self.db.execute(
                    select(func.sum(Order.total_amount)).where(
                        and_(
                            Order.created_at >= today_start,
                            Order.status != OrderStatus.CANCELLED,
                        )
                    )
                )
            ).scalar() or 0

        # 5. Total Sales (Lifetime / All Time)
        # Optimized: Sum Monthly metrics for past months + Daily metrics for the current month
        # This is much faster than summing all Daily metrics as the system grows
        this_month_start = date.today().replace(day=1)
        
        past_months_sales = (
            await self.db.execute(
                select(func.sum(MetricsMonthly.metric_data["total"].as_float())).where(
                    MetricsMonthly.metric_type == "order_revenue"
                )
            )
        ).scalar() or 0

        current_month_sales = (
            await self.db.execute(
                select(func.sum(MetricsDaily.metric_data["total"].as_float())).where(
                    and_(
                        MetricsDaily.metric_type == "order_revenue",
                        MetricsDaily.metric_date >= this_month_start
                    )
                )
            )
        ).scalar() or 0

        total_sales_metric = past_months_sales + current_month_sales

        # 6. Performance Funnel (Cached)
        funnel_metric = (
            await self.db.execute(
                select(MetricsDaily.metric_data).where(
                    and_(
                        MetricsDaily.metric_type == "performance_funnel",
                        MetricsDaily.metric_date == today,
                    )
                )
            )
        ).scalar()
        funnel_data = (
            funnel_metric
            if funnel_metric
            else {"views": 0, "carts": 0, "completed": 0, "conversion_rate": 0}
        )

        # 7. Vouchers Issued Today (Cached with Fallback)
        voucher_metric = (
            await self.db.execute(
                select(MetricsDaily.metric_data).where(
                    and_(
                        MetricsDaily.metric_type == "voucher_issued_total",
                        MetricsDaily.metric_date == today,
                    )
                )
            )
        ).scalar()
        vouchers_total = voucher_metric.get("total", 0) if voucher_metric else 0

        if vouchers_total == 0:
            vouchers_total = (
                await self.db.execute(
                    select(func.sum(LedgerEntry.amount)).where(
                        and_(
                            LedgerEntry.reason == TransactionReason.VOUCHER_PURCHASE,
                            LedgerEntry.type == TransactionType.CREDIT,
                            LedgerEntry.created_at
                            >= datetime.combine(today, datetime.min.time()),
                        )
                    )
                )
            ).scalar() or 0

        return {
            "active_users": active_users,
            "active_products": active_products,
            "brand_store_count": vendor_count,
            "revenue_today": float(today_revenue),
            "total_sales": float(total_sales_metric),
            "vouchers_issued": float(vouchers_total),
            "performance_funnel": funnel_data,
        }

    async def get_pending_tasks(self) -> Dict[str, Any]:
        """
        Get counts of pending administrative tasks from pre-aggregated metrics.
        """
        today = date.today()
        
        # Try fetching from cache/metrics first
        metrics = (
            await self.db.execute(
                select(MetricsDaily.metric_data).where(
                    and_(
                        MetricsDaily.metric_type == "admin_pending_tasks",
                        MetricsDaily.metric_date == today,
                    )
                )
            )
        ).scalar()

        if metrics:
            return metrics

        # Fallback to raw queries if metrics not yet generated for today
        # (This handles the morning gap before the first aggregation run)
        cust_approvals = (
            await self.db.execute(
                select(func.count(Order.id)).where(
                    Order.status == OrderStatus.CUSTOMIZATION_PENDING_APPROVAL
                )
            )
        ).scalar() or 0

        content_reviews = (
            await self.db.execute(
                select(func.count(Content.id)).where(
                    Content.status == ContentStatus.REVIEW
                )
            )
        ).scalar() or 0

        product_reviews = (
            await self.db.execute(
                select(func.count(Product.id)).where(
                    Product.status == ProductStatus.PENDING_REVIEW
                )
            )
        ).scalar() or 0

        open_disputes = (
            await self.db.execute(
                select(func.count(OrderDispute.id)).where(
                    OrderDispute.status.in_(
                        [DisputeStatus.OPEN, DisputeStatus.UNDER_REVIEW]
                    )
                )
            )
        ).scalar() or 0

        return {
            "customization_pending": cust_approvals,
            "content_review_pending": content_reviews,
            "product_review_pending": product_reviews,
            "disputes_open": open_disputes,
        }

    async def get_top_products(self, limit: int = 5) -> List[Dict[str, Any]]:
        """
        Get top products by order frequency from pre-aggregated metrics.
        """
        today = date.today()
        
        # Try fetching from metrics first
        metrics = (
            await self.db.execute(
                select(MetricsDaily.metric_data).where(
                    and_(
                        MetricsDaily.metric_type == "top_products_global",
                        MetricsDaily.metric_date == today,
                    )
                )
            )
        ).scalar()

        if metrics and "products" in metrics:
            return metrics["products"][:limit]

        # Fallback to raw query
        query = (
            select(
                Product.id,
                Product.name,
                func.count(OrderItem.id).label("order_count"),
                func.sum(OrderItem.quantity).label("total_quantity"),
            )
            .join(OrderItem, OrderItem.product_id == Product.id)
            .group_by(Product.id, Product.name)
            .order_by(desc("order_count"))
            .limit(limit)
        )

        result = await self.db.execute(query)
        top_products = []
        for row in result.all():
            top_products.append(
                {
                    "id": row[0],
                    "name": row[1],
                    "order_count": row[2],
                    "total_quantity": int(row[3]),
                }
            )

        return top_products

    async def get_redemption_trends(self, days: int = 30) -> List[Dict[str, Any]]:
        """
        Get daily redemption trends for the last N days.
        """
        end_date = date.today()
        start_date = end_date - timedelta(days=days)

        query = (
            select(MetricsDaily.metric_date, MetricsDaily.metric_data)
            .where(
                and_(
                    MetricsDaily.metric_type == "wallet_redemption_total",
                    MetricsDaily.metric_date >= start_date,
                    MetricsDaily.metric_date <= end_date,
                    MetricsDaily.tenant_id.is_(None),  # Global view for Admin
                )
            )
            .order_by(MetricsDaily.metric_date.asc())
        )

        result = await self.db.execute(query)
        trends = []
        for row in result.all():
            trends.append(
                {"date": row[0].isoformat(), "amount": row[1].get("total", 0)}
            )

        return trends

    async def get_funnel_trends(self, days: int = 30) -> List[Dict[str, Any]]:
        """
        Get historical performance funnel trends.
        """
        end_date = date.today()
        start_date = end_date - timedelta(days=days)

        query = (
            select(MetricsDaily.metric_date, MetricsDaily.metric_data)
            .where(
                and_(
                    MetricsDaily.metric_type == "performance_funnel",
                    MetricsDaily.metric_date >= start_date,
                    MetricsDaily.metric_date <= end_date,
                    MetricsDaily.tenant_id.is_(None),
                )
            )
            .order_by(MetricsDaily.metric_date.asc())
        )

        result = await self.db.execute(query)
        trends = []
        for row in result.all():
            trends.append(
                {
                    "date": row[0].isoformat(),
                    "views": row[1].get("views", 0),
                    "carts": row[1].get("carts", 0),
                    "completed": row[1].get("completed", 0),
                    "conversion_rate": row[1].get("conversion_rate", 0),
                }
            )

        return trends

    async def get_voucher_stats(self) -> Dict[str, Any]:
        """
        Consolidated voucher statistics.
        """
        today = date.today()

        # 1. Total issued (current aggregation)
        issued_metric = (
            await self.db.execute(
                select(MetricsDaily.metric_data).where(
                    and_(
                        MetricsDaily.metric_type == "voucher_issued_total",
                        MetricsDaily.metric_date == today,
                        MetricsDaily.tenant_id.is_(None),
                    )
                )
            )
        ).scalar()
        total_issued = issued_metric.get("total", 0) if issued_metric else 0

        # 2. Total redeemed (all time approx)
        redemption_metric = (
            await self.db.execute(
                select(func.sum(MetricsDaily.metric_data["total"].as_float())).where(
                    and_(
                        MetricsDaily.metric_type == "wallet_redemption_total",
                        MetricsDaily.tenant_id.is_(None),
                    )
                )
            )
        ).scalar() or 0

        return {
            "total_issued": float(total_issued),
            "total_redeemed": float(redemption_metric),
            "active_vouchers_value": float(total_issued) - float(redemption_metric),
        }

    async def get_recent_activities(self, limit: int = 10) -> List[Dict[str, Any]]:
        """
        Get recent platform activities from audit logs.
        """
        from app.audit.models import AuditLog

        query = select(AuditLog).order_by(desc(AuditLog.created_at)).limit(limit)

        result = await self.db.execute(query)
        activities = []
        for log in result.scalars().all():
            activities.append(
                {
                    "id": log.id,
                    "event": log.action,
                    "entity": log.entity_type,
                    "entity_id": log.entity_id,
                    "user_email": log.user_email,
                    "created_at": log.created_at.isoformat(),
                }
            )
        return activities
