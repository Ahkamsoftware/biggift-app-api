"""
Analytics Metrics Models

Database models for pre-aggregated metrics.
Supports daily, weekly, and monthly aggregations.
"""

from datetime import datetime, date
from typing import Optional
from sqlalchemy import (
    Integer,
    String,
    Date,
    DateTime,
    JSON,
    Index,
    ForeignKey,
)
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.sql import func
from app.core.db import Base


class MetricsDaily(Base):
    """
    Daily aggregated metrics.

    Stores pre-computed metrics for fast dashboard queries.
    Updated every 15 minutes by background jobs.
    """

    __tablename__ = "metrics_daily"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # Metric identification
    metric_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    metric_type: Mapped[str] = mapped_column(
        String(50), nullable=False, index=True
    )  # e.g., "product_count", "order_revenue"

    # Tenant scoping
    tenant_id: Mapped[Optional[int]] = mapped_column(
        Integer,
        ForeignKey("vendors.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )  # NULL for global metrics

    # Metric data (flexible JSON storage)
    metric_data: Mapped[dict] = mapped_column(
        JSON, nullable=False
    )  # e.g., {"count": 150, "total": 45000}

    # Metadata
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now(), nullable=False
    )

    __table_args__ = (
        # Unique constraint: one metric per date/type/tenant
        Index(
            "ix_metrics_daily_unique",
            "metric_date",
            "metric_type",
            "tenant_id",
            unique=True,
        ),
        # Query optimization indexes
        Index("ix_metrics_daily_tenant_type", "tenant_id", "metric_type"),
        Index("ix_metrics_daily_date_type", "metric_date", "metric_type"),
    )

    def __repr__(self) -> str:
        return f"<MetricsDaily date={self.metric_date} type={self.metric_type} tenant={self.tenant_id}>"


class MetricsWeekly(Base):
    """
    Weekly aggregated metrics.

    Aggregated from daily metrics for longer-term trends.
    """

    __tablename__ = "metrics_weekly"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # Week identification (start date of week)
    week_start_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    metric_type: Mapped[str] = mapped_column(String(50), nullable=False, index=True)

    # Tenant scoping
    tenant_id: Mapped[Optional[int]] = mapped_column(
        Integer,
        ForeignKey("vendors.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )

    # Metric data
    metric_data: Mapped[dict] = mapped_column(JSON, nullable=False)

    # Metadata
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now(), nullable=False
    )

    __table_args__ = (
        Index(
            "ix_metrics_weekly_unique",
            "week_start_date",
            "metric_type",
            "tenant_id",
            unique=True,
        ),
        Index("ix_metrics_weekly_tenant_type", "tenant_id", "metric_type"),
    )

    def __repr__(self) -> str:
        return f"<MetricsWeekly week={self.week_start_date} type={self.metric_type} tenant={self.tenant_id}>"


class MetricsMonthly(Base):
    """
    Monthly aggregated metrics.

    Aggregated from weekly metrics for historical analysis.
    """

    __tablename__ = "metrics_monthly"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # Month identification (year-month)
    year: Mapped[int] = mapped_column(Integer, nullable=False, index=True)
    month: Mapped[int] = mapped_column(Integer, nullable=False, index=True)
    metric_type: Mapped[str] = mapped_column(String(50), nullable=False, index=True)

    # Tenant scoping
    tenant_id: Mapped[Optional[int]] = mapped_column(
        Integer,
        ForeignKey("vendors.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )

    # Metric data
    metric_data: Mapped[dict] = mapped_column(JSON, nullable=False)

    # Metadata
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now(), nullable=False
    )

    __table_args__ = (
        Index(
            "ix_metrics_monthly_unique",
            "year",
            "month",
            "metric_type",
            "tenant_id",
            unique=True,
        ),
        Index("ix_metrics_monthly_tenant_type", "tenant_id", "metric_type"),
    )

    def __repr__(self) -> str:
        return f"<MetricsMonthly {self.year}-{self.month:02d} type={self.metric_type} tenant={self.tenant_id}>"


class PerformanceEvent(Base):
    """
    Raw event log for funnel tracking.
    Records product impressions, card clicks, and session starts.
    """

    __tablename__ = "performance_events"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    event_type: Mapped[str] = mapped_column(
        String(50), nullable=False, index=True
    )  # "product_view", "category_view"

    user_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True
    )

    vendor_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("vendors.id", ondelete="CASCADE"), nullable=True, index=True
    )

    product_id: Mapped[Optional[int]] = mapped_column(
        Integer,
        ForeignKey("products.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )

    event_metadata: Mapped[dict] = mapped_column(
        JSON, nullable=True
    )  # user_agent, referrer, etc.

    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False, index=True
    )

    __table_args__ = (
        Index("ix_perf_events_product_type", "product_id", "event_type"),
        Index("ix_perf_events_vendor_type", "vendor_id", "event_type"),
    )
