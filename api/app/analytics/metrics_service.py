"""
Metrics Service

Query pre-aggregated metrics with tenant awareness.
Provides dashboard-safe analytics without impacting transactional performance.
"""

import logging
from datetime import date, datetime, timedelta
from typing import Dict, List, Optional, Any
from sqlalchemy import select, and_
from sqlalchemy.ext.asyncio import AsyncSession

from app.analytics.metrics_models import MetricsDaily, MetricsWeekly, MetricsMonthly
from app.core.tenant_context import TenantContext
from app.core.exceptions import ValidationError

logger = logging.getLogger(__name__)


class MetricsService:
    """Service for querying pre-aggregated metrics"""

    def __init__(
        self,
        db: AsyncSession,
        tenant_context: Optional[TenantContext] = None,
        is_admin_bypass: bool = False,
    ):
        """
        Initialize metrics service.

        Args:
            db: Database session
            tenant_context: Current tenant context
            is_admin_bypass: Whether admin is bypassing tenant filter
        """
        self.db = db
        self.tenant_context = tenant_context
        self.is_admin_bypass = is_admin_bypass

    async def get_daily_metrics(
        self,
        metric_type: str,
        start_date: date,
        end_date: date,
        tenant_id: Optional[int] = None,
    ) -> List[Dict[str, Any]]:
        """
        Get daily metrics for a date range.

        Args:
            metric_type: Type of metric (e.g., "order_revenue")
            start_date: Start date (inclusive)
            end_date: End date (inclusive)
            tenant_id: Specific tenant ID (overrides context)

        Returns:
            List of metric records
        """
        # Determine tenant filter
        filter_tenant_id = self._get_filter_tenant_id(tenant_id)

        # Build query
        query = select(MetricsDaily).where(
            and_(
                MetricsDaily.metric_type == metric_type,
                MetricsDaily.metric_date >= start_date,
                MetricsDaily.metric_date <= end_date,
            )
        )

        # Apply tenant filter
        if filter_tenant_id is not None:
            query = query.where(MetricsDaily.tenant_id == filter_tenant_id)
        elif not self.is_admin_bypass:
            # Non-admin without tenant context sees only global metrics
            query = query.where(MetricsDaily.tenant_id.is_(None))

        # Execute query
        result = await self.db.execute(query.order_by(MetricsDaily.metric_date.asc()))
        metrics = result.scalars().all()

        # Convert to dict list
        return [
            {
                "date": metric.metric_date.isoformat(),
                "data": metric.metric_data,
                "tenant_id": metric.tenant_id,
                "updated_at": metric.updated_at.isoformat(),
            }
            for metric in metrics
        ]

    async def get_weekly_metrics(
        self,
        metric_type: str,
        weeks: int = 12,
        tenant_id: Optional[int] = None,
    ) -> List[Dict[str, Any]]:
        """
        Get weekly metrics for the last N weeks.

        Args:
            metric_type: Type of metric
            weeks: Number of weeks to retrieve
            tenant_id: Specific tenant ID

        Returns:
            List of metric records
        """
        # Calculate start date (N weeks ago)
        start_date = date.today() - timedelta(weeks=weeks)

        # Determine tenant filter
        filter_tenant_id = self._get_filter_tenant_id(tenant_id)

        # Build query
        query = select(MetricsWeekly).where(
            and_(
                MetricsWeekly.metric_type == metric_type,
                MetricsWeekly.week_start_date >= start_date,
            )
        )

        # Apply tenant filter
        if filter_tenant_id is not None:
            query = query.where(MetricsWeekly.tenant_id == filter_tenant_id)
        elif not self.is_admin_bypass:
            query = query.where(MetricsWeekly.tenant_id.is_(None))

        # Execute query
        result = await self.db.execute(
            query.order_by(MetricsWeekly.week_start_date.asc())
        )
        metrics = result.scalars().all()

        return [
            {
                "week_start": metric.week_start_date.isoformat(),
                "data": metric.metric_data,
                "tenant_id": metric.tenant_id,
                "updated_at": metric.updated_at.isoformat(),
            }
            for metric in metrics
        ]

    async def get_monthly_metrics(
        self,
        metric_type: str,
        months: int = 12,
        tenant_id: Optional[int] = None,
    ) -> List[Dict[str, Any]]:
        """
        Get monthly metrics for the last N months.

        Args:
            metric_type: Type of metric
            months: Number of months to retrieve
            tenant_id: Specific tenant ID

        Returns:
            List of metric records
        """
        # Calculate start year/month
        today = date.today()
        start_date = today - timedelta(days=months * 30)  # Approximate

        # Determine tenant filter
        filter_tenant_id = self._get_filter_tenant_id(tenant_id)

        # Build query
        query = select(MetricsMonthly).where(MetricsMonthly.metric_type == metric_type)

        # Apply tenant filter
        if filter_tenant_id is not None:
            query = query.where(MetricsMonthly.tenant_id == filter_tenant_id)
        elif not self.is_admin_bypass:
            query = query.where(MetricsMonthly.tenant_id.is_(None))

        # Execute query
        result = await self.db.execute(
            query.order_by(MetricsMonthly.year.asc(), MetricsMonthly.month.asc())
        )
        metrics = result.scalars().all()

        # Filter by date range and convert to dict
        return [
            {
                "year": metric.year,
                "month": metric.month,
                "data": metric.metric_data,
                "tenant_id": metric.tenant_id,
                "updated_at": metric.updated_at.isoformat(),
            }
            for metric in metrics
            if date(metric.year, metric.month, 1) >= start_date
        ]

    async def get_latest_metric(
        self,
        metric_type: str,
        tenant_id: Optional[int] = None,
    ) -> Optional[Dict[str, Any]]:
        """
        Get the most recent metric value.

        Args:
            metric_type: Type of metric
            tenant_id: Specific tenant ID

        Returns:
            Latest metric record or None
        """
        # Determine tenant filter
        filter_tenant_id = self._get_filter_tenant_id(tenant_id)

        # Build query
        query = select(MetricsDaily).where(MetricsDaily.metric_type == metric_type)

        # Apply tenant filter
        if filter_tenant_id is not None:
            query = query.where(MetricsDaily.tenant_id == filter_tenant_id)
        elif not self.is_admin_bypass:
            query = query.where(MetricsDaily.tenant_id.is_(None))

        # Get latest
        result = await self.db.execute(
            query.order_by(MetricsDaily.metric_date.desc()).limit(1)
        )
        metric = result.scalar_one_or_none()

        if not metric:
            return None

        return {
            "date": metric.metric_date.isoformat(),
            "data": metric.metric_data,
            "tenant_id": metric.tenant_id,
            "updated_at": metric.updated_at.isoformat(),
        }

    def _get_filter_tenant_id(self, explicit_tenant_id: Optional[int]) -> Optional[int]:
        """
        Determine tenant ID for filtering.

        Args:
            explicit_tenant_id: Explicitly provided tenant ID

        Returns:
            Tenant ID to use for filtering, or None for global metrics
        """
        # Explicit tenant ID takes precedence (admin use case)
        if explicit_tenant_id is not None:
            if not self.is_admin_bypass and self.tenant_context:
                # Non-admin can only query their own tenant
                if explicit_tenant_id != self.tenant_context.vendor_id:
                    raise ValidationError(
                        "Cannot query metrics for other tenants",
                        details={"requested_tenant": explicit_tenant_id},
                    )
            return explicit_tenant_id

        # Use tenant context if available
        if self.tenant_context:
            return self.tenant_context.vendor_id

        # No tenant filtering (global metrics or admin)
        return None
