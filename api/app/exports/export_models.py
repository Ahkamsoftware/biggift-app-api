"""
Export Models

Database models for tracking export jobs and audit logs.
"""

from datetime import datetime
from typing import Optional
from enum import Enum
from sqlalchemy import (
    Integer,
    String,
    DateTime,
    JSON,
    ForeignKey,
    Index,
    Enum as SAEnum,
)
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.sql import func
from app.core.db import Base


class ExportStatus(str, Enum):
    """Export job status"""

    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"
    EXPIRED = "expired"


class ExportJob(Base):
    """
    Tracks async export jobs.

    For exports > 10,000 rows, jobs are queued and processed asynchronously.
    """

    __tablename__ = "export_jobs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # User who requested export
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=False, index=True
    )

    # Export details
    domain: Mapped[str] = mapped_column(String(50), nullable=False)
    filters: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    format: Mapped[str] = mapped_column(
        String(10), nullable=False, default="csv"
    )  # csv or excel

    # Status
    status: Mapped[ExportStatus] = mapped_column(
        SAEnum(ExportStatus), nullable=False, default=ExportStatus.PENDING, index=True
    )

    # Results
    file_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    row_count: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    file_size_bytes: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    error_message: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False, index=True
    )
    started_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    expires_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime, nullable=True
    )  # File expires after 24 hours

    __table_args__ = (
        Index("ix_export_jobs_user_status", "user_id", "status"),
        Index("ix_export_jobs_created", "created_at"),
    )

    def __repr__(self) -> str:
        return f"<ExportJob id={self.id} domain={self.domain} status={self.status}>"


class ExportAuditLog(Base):
    """
    Immutable audit trail of all exports.

    Tracks who exported what data, when, and how much.
    """

    __tablename__ = "export_audit_log"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # Export identification
    export_job_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("export_jobs.id"), nullable=True, index=True
    )  # NULL for sync exports

    # User who exported
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=False, index=True
    )

    # Tenant scoping
    tenant_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("vendors.id"), nullable=True, index=True
    )

    # Export details
    domain: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    filters: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    row_count: Mapped[int] = mapped_column(Integer, nullable=False)
    file_size_bytes: Mapped[int] = mapped_column(Integer, nullable=False)

    # Timestamp
    exported_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False, index=True
    )

    __table_args__ = (
        Index("ix_export_audit_user_domain", "user_id", "domain"),
        Index("ix_export_audit_tenant_domain", "tenant_id", "domain"),
        Index("ix_export_audit_exported_at", "exported_at"),
    )

    def __repr__(self) -> str:
        return f"<ExportAuditLog id={self.id} domain={self.domain} user={self.user_id}>"
