"""
Email Delivery Log Models

Database models for tracking email delivery status, failures,
and retry attempts for observability and debugging.
"""

from datetime import datetime
from sqlalchemy import (
    Integer,
    String,
    Boolean,
    DateTime,
    JSON,
    Text,
    Index,
    ForeignKey,
)
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.sql import func
from app.core.db import Base


class EmailLog(Base):
    """
    Email delivery log for observability and audit trail.
    
    Tracks all email sending attempts including success, failure,
    retries, and provider responses.
    """
    __tablename__ = "email_logs"
    
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    
    # Email Identifiers
    email_id: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
        index=True,
        comment="Email provider ID or generated ID"
    )
    batch_id: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True,
        index=True,
        comment="Batch ID for bulk sends"
    )
    
    # Recipient Information
    recipient_email: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
        index=True,
        comment="Recipient email address"
    )
    recipient_user_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
        comment="User ID if recipient is a user"
    )
    
    # Email Content Metadata
    subject: Mapped[str] = mapped_column(
        String(998),
        nullable=False,
        comment="Email subject line"
    )
    email_type: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        index=True,
        comment="Email type: employee_invite, password_reset, etc."
    )
    
    # Delivery Status
    status: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        index=True,
        comment="Delivery status: pending, sent, failed, queued"
    )
    
    # Test Mode Tracking
    is_test_mode: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False,
        index=True,
        comment="Whether email was sent in test mode"
    )
    original_recipient_email: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True,
        comment="Original recipient if sent in test mode"
    )
    test_recipient_email: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True,
        comment="Test recipient if sent in test mode"
    )
    
    # Provider Response
    provider_response: Mapped[dict | None] = mapped_column(
        JSON,
        nullable=True,
        comment="Raw response from email provider"
    )
    
    # Error Tracking
    error_message: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
        comment="Error message if delivery failed"
    )
    retry_count: Mapped[int] = mapped_column(
        Integer,
        default=0,
        nullable=False,
        comment="Number of retry attempts"
    )
    
    # Metadata
    email_metadata: Mapped[dict | None] = mapped_column(
        JSON,
        nullable=True,
        comment="Additional metadata (vendor_id, tags, etc.)"
    )
    
    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
        comment="Log creation timestamp"
    )
    sent_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
        comment="Actual send timestamp"
    )
    
    # Indexes for common queries
    __table_args__ = (
        Index("ix_email_logs_type_status", "email_type", "status"),
        Index("ix_email_logs_user_type", "recipient_user_id", "email_type"),
        Index("ix_email_logs_batch_status", "batch_id", "status"),
        Index("ix_email_logs_test_mode", "is_test_mode"),
        Index("ix_email_logs_created_at", "created_at"),
    )


class EmailDeliveryMetrics(Base):
    """
    Aggregated email delivery metrics for monitoring.
    
    Stores hourly/daily aggregates for quick dashboard queries
    without full table scans.
    """
    __tablename__ = "email_delivery_metrics"
    
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    
    # Time Window
    period_start: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        index=True,
        comment="Start of aggregation period"
    )
    period_end: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        comment="End of aggregation period"
    )
    granularity: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        comment="hourly, daily, weekly"
    )
    
    # Email Type
    email_type: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        index=True,
        comment="Email type being tracked"
    )
    
    # Metrics
    total_sent: Mapped[int] = mapped_column(
        Integer,
        default=0,
        nullable=False,
        comment="Total emails sent"
    )
    total_failed: Mapped[int] = mapped_column(
        Integer,
        default=0,
        nullable=False,
        comment="Total emails failed"
    )
    total_queued: Mapped[int] = mapped_column(
        Integer,
        default=0,
        nullable=False,
        comment="Total emails queued"
    )
    
    # Performance
    avg_delivery_time_ms: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True,
        comment="Average delivery time in milliseconds"
    )
    
    # Test Mode Stats
    test_mode_count: Mapped[int] = mapped_column(
        Integer,
        default=0,
        nullable=False,
        comment="Test mode emails count"
    )
    
    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )
    
    __table_args__ = (
        Index("ix_metrics_period_type", "period_start", "email_type"),
    )
