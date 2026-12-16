"""
Analytics API Endpoints

RESTful API for querying pre-aggregated metrics.
"""

import logging
from datetime import date, timedelta
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.auth.dependencies import get_current_user
from app.rbac.dependencies import require_permission
from app.core.tenant_context import get_tenant_context, TenantContext
from app.users.models import User
from app.analytics.metrics_service import MetricsService
from app.analytics.admin_service import AdminAnalyticsService
from app.analytics.vendor_service import VendorAnalyticsService
from app.core.tenant_context import (
    get_tenant_context,
    TenantContext,
    require_active_vendor,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/analytics", tags=["ADMIN - ANALYTICS"])


async def _metrics_reader(
    current_user: User = Depends(get_current_user),
    tenant_context: Optional[TenantContext] = Depends(get_tenant_context),
) -> None:
    """
    Platform metrics are for platform admins, or for a client admin (scoped by
    their tenant context). Before this guard any signed-in customer or employee
    could read platform-wide order, revenue, user and wallet figures.
    """
    user_type = getattr(current_user.user_type, "value", current_user.user_type)
    if user_type in ("SUPER_ADMIN", "ADMIN"):
        return
    if user_type == "VENDOR_ADMIN" and tenant_context is not None:
        return
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Not allowed to view analytics",
    )


@router.get("/products", dependencies=[Depends(_metrics_reader)])
async def get_product_metrics(
    days: int = Query(default=30, ge=1, le=365, description="Number of days"),
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
    tenant_context: Optional[TenantContext] = Depends(get_tenant_context),
):
    """Get product metrics (Active, Out-of-stock, Category distribution)."""
    service = MetricsService(db=db, tenant_context=tenant_context)

    end_date = date.today()
    start_date = end_date - timedelta(days=days)

    # Get latest metrics
    active_products = await service.get_latest_metric("product_active_count")
    out_of_stock = await service.get_latest_metric("product_out_of_stock_count")
    category_dist = await service.get_latest_metric("product_category_distribution")

    return {
        "active_products": active_products,
        "out_of_stock": out_of_stock,
        "category_distribution": category_dist,
        "freshness": {
            "as_of": active_products["updated_at"] if active_products else None,
            "is_realtime": False,
            "cache_ttl": 900,  # 15 minutes
        },
    }


@router.get("/orders", dependencies=[Depends(_metrics_reader)])
async def get_order_metrics(
    days: int = Query(default=30, ge=1, le=365, description="Number of days"),
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
    tenant_context: Optional[TenantContext] = Depends(get_tenant_context),
):
    """Get order metrics (Status distribution, Revenue, AOV, Cancellation rate)."""
    service = MetricsService(db=db, tenant_context=tenant_context)

    end_date = date.today()
    start_date = end_date - timedelta(days=days)

    # Get daily revenue trend
    revenue_trend = await service.get_daily_metrics(
        metric_type="order_revenue",
        start_date=start_date,
        end_date=end_date,
    )

    # Get latest aggregated metrics
    orders_by_status = await service.get_latest_metric("order_status_distribution")
    avg_order_value = await service.get_latest_metric("order_avg_value")
    cancellation_rate = await service.get_latest_metric("order_cancellation_rate")

    return {
        "revenue_trend": revenue_trend,
        "orders_by_status": orders_by_status,
        "avg_order_value": avg_order_value,
        "cancellation_rate": cancellation_rate,
        "freshness": {
            "as_of": orders_by_status["updated_at"] if orders_by_status else None,
            "is_realtime": False,
            "cache_ttl": 900,
        },
    }


@router.get("/wallets", dependencies=[Depends(_metrics_reader)])
async def get_wallet_metrics(
    days: int = Query(default=30, ge=1, le=365, description="Number of days"),
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
    tenant_context: Optional[TenantContext] = Depends(get_tenant_context),
):
    """Get wallet metrics (Funding, Points usage, Balance trends)."""
    service = MetricsService(db=db, tenant_context=tenant_context)

    end_date = date.today()
    start_date = end_date - timedelta(days=days)

    # Get daily balance trends
    balance_trend = await service.get_daily_metrics(
        metric_type="wallet_balance_trend",
        start_date=start_date,
        end_date=end_date,
    )

    # Get latest metrics
    total_funded = await service.get_latest_metric("wallet_total_funded")
    points_summary = await service.get_latest_metric("wallet_points_summary")

    return {
        "balance_trend": balance_trend,
        "total_funded": total_funded,
        "points_summary": points_summary,
        "freshness": {
            "as_of": total_funded["updated_at"] if total_funded else None,
            "is_realtime": False,
            "cache_ttl": 900,
        },
    }


@router.get("/users", dependencies=[Depends(_metrics_reader)])
async def get_user_metrics(
    days: int = Query(default=30, ge=1, le=365, description="Number of days"),
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
    tenant_context: Optional[TenantContext] = Depends(get_tenant_context),
):
    """Get user engagement metrics (Active users, Registrations, Engagement rates)."""
    service = MetricsService(db=db, tenant_context=tenant_context)

    end_date = date.today()
    start_date = end_date - timedelta(days=days)

    # Get daily registration trend
    registration_trend = await service.get_daily_metrics(
        metric_type="user_new_registrations",
        start_date=start_date,
        end_date=end_date,
    )

    # Get latest metrics
    active_users = await service.get_latest_metric("user_active_count")
    engagement = await service.get_latest_metric("user_engagement_rate")

    return {
        "registration_trend": registration_trend,
        "active_users": active_users,
        "engagement": engagement,
        "freshness": {
            "as_of": active_users["updated_at"] if active_users else None,
            "is_realtime": False,
            "cache_ttl": 900,
        },
    }


@router.get("/admin/dashboard/stats")
@require_permission("DASHBOARD_VIEW")
async def get_admin_dashboard_stats(
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Real-time platform statistics for Admin Dashboard.
    """
    service = AdminAnalyticsService(db)
    return await service.get_realtime_stats()


@router.get("/admin/dashboard/metrics")
@require_permission("DASHBOARD_VIEW")
async def get_admin_dashboard_metrics_alias(
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Alias for /stats to match dashboard specification.
    """
    service = AdminAnalyticsService(db)
    return await service.get_realtime_stats()


@router.get("/admin/dashboard/pending-tasks")
@require_permission("DASHBOARD_VIEW")
async def get_admin_pending_tasks(
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Counts of pending administrative tasks.
    """
    service = AdminAnalyticsService(db)
    return await service.get_pending_tasks()


@router.get("/admin/dashboard/top-products")
@require_permission("DASHBOARD_VIEW")
async def get_admin_top_products(
    limit: int = Query(default=5, ge=1, le=20),
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Top products by order frequency.
    """
    service = AdminAnalyticsService(db)
    return await service.get_top_products(limit=limit)


@router.get("/admin/dashboard/redemption-trends")
@require_permission("DASHBOARD_VIEW")
async def get_admin_redemption_trends(
    days: int = Query(default=30, ge=1, le=90),
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Daily redemption (spend) trends.
    """
    service = AdminAnalyticsService(db)
    return await service.get_redemption_trends(days=days)


@router.get("/admin/dashboard/funnel")
@require_permission("DASHBOARD_VIEW")
async def get_admin_funnel_trends(
    days: int = Query(default=30, ge=1, le=90),
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Historical performance funnel trends.
    """
    service = AdminAnalyticsService(db)
    return await service.get_funnel_trends(days=days)


@router.get("/admin/dashboard/vouchers")
@require_permission("DASHBOARD_VIEW")
async def get_admin_voucher_stats(
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Consolidated voucher statistics (issued vs redeemed).
    """
    service = AdminAnalyticsService(db)
    return await service.get_voucher_stats()


@router.get("/admin/dashboard/activity")
@require_permission("DASHBOARD_VIEW")
async def get_admin_recent_activity(
    limit: int = Query(default=10, ge=1, le=50),
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Get recent platform activity timeline.
    """
    service = AdminAnalyticsService(db)
    return await service.get_recent_activities(limit=limit)


@router.get("/vendor/dashboard/summary")
async def get_vendor_dashboard_summary(
    db: AsyncSession = Depends(get_session),
    tenant_context: TenantContext = Depends(require_active_vendor),
):
    """
    Consolidated dashboard summary for Vendor Admins.
    Includes sales overview, voucher stats, low stock alerts, and recent activity.
    """
    service = VendorAnalyticsService(db, tenant_context.vendor_id)

    sales = await service.get_sales_overview()
    vouchers = await service.get_voucher_stats()
    alerts = await service.get_low_stock_alerts()
    activity = await service.get_recent_activities()

    return {
        "sales": sales,
        "vouchers": vouchers,
        "low_stock_alerts": alerts,
        "recent_activity": activity,
        "vendor_info": {
            "id": tenant_context.vendor_id,
            "slug": tenant_context.vendor_slug,
            "status": tenant_context.vendor_status,
        },
    }
