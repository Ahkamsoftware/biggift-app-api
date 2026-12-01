from datetime import datetime, timedelta
from typing import Optional
from sqlalchemy import select, func, and_
from sqlalchemy.ext.asyncio import AsyncSession
from decimal import Decimal

from app.users.models import User
from app.products.models import Product
from app.vendors.models import Vendor, VendorStatus
from app.orders.models import Order
from app.products.enums import ProductStatus
from app.orders.enums import PaymentStatus
from app.wallets.models import Wallet, Voucher
from app.wallets.enums import WalletType
from app.dashboard.schemas import DashboardMetric, DashboardMetrics
from app.dashboard.enums import DashboardTrend
from app.profiles.models import EmployeeProfile


class MetricsService:
    @staticmethod
    async def get_metrics(
        db: AsyncSession,
        vendor_id: Optional[int] = None,
        role: str = "SUPER_ADMIN"
    ) -> DashboardMetrics:
        # Determine date ranges
        now = datetime.utcnow()
        first_day_current_month = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        first_day_last_month = (first_day_current_month - timedelta(days=1)).replace(day=1)
        
        # Parallel queries for current month metrics
        # (Actually we want total counts, not just this month, but we need last month's comparison)
        
        # Total Users
        total_users_curr = await MetricsService._get_count(db, User)
        total_users_prev = await MetricsService._get_count(db, User, end_date=first_day_current_month)
        metrics_users = MetricsService._calculate_metric("Total Users", total_users_curr, total_users_prev)

        # Active Products
        prod_filter = [Product.status == ProductStatus.PUBLISHED]
        total_prods_curr = await MetricsService._get_count(db, Product, filters=prod_filter)
        total_prods_prev = await MetricsService._get_count(db, Product, filters=prod_filter, end_date=first_day_current_month)
        metrics_prods = MetricsService._calculate_metric("Active Products", total_prods_curr, total_prods_prev)

        # Brand Stores (Vendors)
        vendor_filter = [Vendor.status == VendorStatus.ACTIVE]
        total_vendors_curr = await MetricsService._get_count(db, Vendor, filters=vendor_filter)
        total_vendors_prev = await MetricsService._get_count(db, Vendor, filters=vendor_filter, end_date=first_day_current_month)
        metrics_vendors = MetricsService._calculate_metric("Brand Stores", total_vendors_curr, total_vendors_prev)

        # Revenue
        # Revenue is sum of Order.total_amount for PAID orders
        rev_filter = [Order.payment_status == PaymentStatus.CAPTURED]
        if vendor_id:
            rev_filter.append(Order.vendor_id == vendor_id)
            
        rev_curr = await MetricsService._get_sum(db, Order.total_amount, filters=rev_filter)
        rev_prev = await MetricsService._get_sum(db, Order.total_amount, filters=rev_filter, end_date=first_day_current_month)
        metrics_revenue = MetricsService._calculate_metric("Revenue", float(rev_curr), float(rev_prev), is_currency=True)

        # Total Orders
        order_filter = []
        if vendor_id:
            order_filter.append(Order.vendor_id == vendor_id)
        total_orders_curr = await MetricsService._get_count(db, Order, filters=order_filter)
        total_orders_prev = await MetricsService._get_count(db, Order, filters=order_filter, end_date=first_day_current_month)
        metrics_orders = MetricsService._calculate_metric("Total Orders", total_orders_curr, total_orders_prev)

        # Team Members (Vendor Only)
        metrics_team = None
        if vendor_id:
            team_filter = [EmployeeProfile.vendor_id == vendor_id]
            team_curr = await MetricsService._get_count(db, EmployeeProfile, filters=team_filter)
            team_prev = await MetricsService._get_count(db, EmployeeProfile, filters=team_filter, end_date=first_day_current_month)
            metrics_team = MetricsService._calculate_metric("Team Members", team_curr, team_prev)

        # Vouchers Distributed & Remaining Balance (Vendor Only)
        metrics_vouchers = None
        metrics_balance = None
        if vendor_id:
            # Vouchers Distributed
            vouchers_filter = [Voucher.vendor_id == vendor_id]
            vouchers_curr = await MetricsService._get_sum(db, Voucher.amount, filters=vouchers_filter)
            vouchers_prev = await MetricsService._get_sum(db, Voucher.amount, filters=vouchers_filter, end_date=first_day_current_month)
            metrics_vouchers = MetricsService._calculate_metric("Vouchers Distributed", float(vouchers_curr), float(vouchers_prev), is_currency=True)
            
            # Remaining Balance
            wallet_filter = [Wallet.vendor_id == vendor_id, Wallet.wallet_type == WalletType.VENDOR]
            wallet = await db.execute(select(Wallet).where(and_(*wallet_filter)))
            vendor_wallet = wallet.scalar_one_or_none()
            balance_curr = float(vendor_wallet.balance) if vendor_wallet else 0.0
            metrics_balance = MetricsService._calculate_metric("Remaining Balance", balance_curr, 0, is_currency=True)

        return DashboardMetrics(
            total_users=metrics_users if role in ["SUPER_ADMIN", "ADMIN"] else None,
            active_products=metrics_prods,
            brand_stores=metrics_vendors if role in ["SUPER_ADMIN", "ADMIN"] else None,
            revenue=metrics_revenue if role != "VENDOR_EMPLOYEE" else None,
            total_orders=metrics_orders,
            team_members=metrics_team if role in ["VENDOR_ADMIN", "VENDOR_EMPLOYEE"] else None,
            vouchers_distributed=metrics_vouchers if role in ["VENDOR_ADMIN", "VENDOR_EMPLOYEE"] else None,
            remaining_balance=metrics_balance if role in ["VENDOR_ADMIN", "VENDOR_EMPLOYEE"] else None
        )

    @staticmethod
    async def _get_count(db: AsyncSession, model, filters=None, end_date=None) -> int:
        query = select(func.count(model.id))
        if filters:
            query = query.where(and_(*filters))
        if end_date:
            query = query.where(model.created_at < end_date)
        
        result = await db.execute(query)
        return result.scalar() or 0

    @staticmethod
    async def _get_sum(db: AsyncSession, column, filters=None, end_date=None) -> Decimal:
        query = select(func.sum(column))
        if filters:
            query = query.where(and_(*filters))
        if end_date:
            model = column.class_
            query = query.where(model.created_at < end_date)
            
        result = await db.execute(query)
        return result.scalar() or Decimal(0)

    @staticmethod
    def _calculate_metric(label: str, current: float, previous: float, is_currency: bool = False) -> DashboardMetric:
        if previous == 0:
            percentage = 100.0 if current > 0 else 0.0
        else:
            percentage = ((current - previous) / previous) * 100

        trend = DashboardTrend.INCREASE if percentage > 0 else (
            DashboardTrend.DECREASE if percentage < 0 else DashboardTrend.STABLE
        )
        
        if is_currency:
            display_value = f"₹{current:,.2f}"
        else:
            display_value = f"{int(current):,}"

        return DashboardMetric(
            label=label,
            count=float(current),
            percentage_change=round(abs(percentage), 2),
            trend=trend,
            display_value=display_value
        )
