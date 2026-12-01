"""
Security Audit Infrastructure for BigWish Multi-Tenancy

This module provides security audit logging for tenant violations and other
security events. All tenant isolation violations are logged for compliance
and forensic analysis.
"""

import logging
from datetime import datetime
from enum import Enum
from typing import Optional
from sqlalchemy import (
    Integer,
    String,
    DateTime,
    Text,
    JSON,
    Enum as SAEnum,
    Index,
)
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.sql import func
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import Base

logger = logging.getLogger(__name__)


class SecurityEventType(str, Enum):
    """Types of security events to audit"""

    TENANT_VIOLATION = "TENANT_VIOLATION"  # Cross-vendor access attempt
    TENANT_MISMATCH = "TENANT_MISMATCH"  # Resource belongs to different vendor
    TENANT_CONTEXT_MISSING = "TENANT_CONTEXT_MISSING"  # Missing context for vendor user
    VENDOR_SUSPENDED_ACCESS = (
        "VENDOR_SUSPENDED_ACCESS"  # Suspended vendor access attempt
    )
    UNAUTHORIZED_ACCESS = "UNAUTHORIZED_ACCESS"  # General auth failure
    PERMISSION_DENIED = "PERMISSION_DENIED"  # RBAC failure


class SecurityAuditLog(Base):
    """
    Immutable audit log for security events.

    This table records all security violations, especially tenant isolation
    breaches. It supports compliance requirements and forensic analysis.

    CRITICAL: This table is append-only. Never delete or update records.
    """

    __tablename__ = "security_audit_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # Event classification
    event_type: Mapped[SecurityEventType] = mapped_column(
        SAEnum(SecurityEventType, native_enum=False), nullable=False, index=True
    )
    severity: Mapped[str] = mapped_column(
        String(20), nullable=False, index=True
    )  # INFO, WARNING, CRITICAL

    # User information
    user_id: Mapped[int | None] = mapped_column(Integer, nullable=True, index=True)
    user_email: Mapped[str | None] = mapped_column(String, nullable=True)
    user_type: Mapped[str | None] = mapped_column(String(50), nullable=True)

    # Tenant information
    user_vendor_id: Mapped[int | None] = mapped_column(
        Integer, nullable=True, index=True
    )  # User's vendor
    resource_vendor_id: Mapped[int | None] = mapped_column(
        Integer, nullable=True, index=True
    )  # Resource's vendor

    # Resource information
    resource_type: Mapped[str | None] = mapped_column(
        String(50), nullable=True, index=True
    )  # Order, Product, etc.
    resource_id: Mapped[str | None] = mapped_column(String(100), nullable=True)

    # Request information
    endpoint: Mapped[str | None] = mapped_column(String(255), nullable=True)
    http_method: Mapped[str | None] = mapped_column(String(10), nullable=True)
    ip_address: Mapped[str | None] = mapped_column(String(45), nullable=True)
    user_agent: Mapped[str | None] = mapped_column(Text, nullable=True)
    request_id: Mapped[str | None] = mapped_column(
        String(100), nullable=True, index=True
    )

    # Additional context
    message: Mapped[str | None] = mapped_column(Text, nullable=True)
    extra_data: Mapped[dict | None] = mapped_column(
        JSON, nullable=True
    )  # Flexible additional data

    # Timestamp
    timestamp: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False, index=True
    )

    # Indexes for common queries
    __table_args__ = (
        Index("ix_security_audit_user_timestamp", "user_id", "timestamp"),
        Index("ix_security_audit_event_timestamp", "event_type", "timestamp"),
        Index("ix_security_audit_vendor_timestamp", "user_vendor_id", "timestamp"),
        Index(
            "ix_security_audit_violation",
            "event_type",
            "user_vendor_id",
            "resource_vendor_id",
        ),
    )

    def __repr__(self) -> str:
        return (
            f"<SecurityAuditLog id={self.id} event={self.event_type} "
            f"user_id={self.user_id}>"
        )


class SecurityAuditService:
    """
    Service for logging security events.

    This service provides methods to log various security violations
    and events for audit and compliance purposes.
    """

    async def log_tenant_violation(
        self,
        db: AsyncSession,
        user_id: int,
        user_email: str,
        user_type: str,
        user_vendor_id: int,
        resource_type: str,
        resource_id: str,
        resource_vendor_id: int,
        endpoint: str,
        http_method: str,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
        request_id: Optional[str] = None,
        message: Optional[str] = None,
    ) -> SecurityAuditLog:
        """
        Log a tenant isolation violation.

        This is called when a user attempts to access data from a different vendor.

        Args:
            db: Database session
            user_id: User who attempted access
            user_email: User's email
            user_type: User's type
            user_vendor_id: User's vendor ID
            resource_type: Type of resource accessed
            resource_id: Resource identifier
            resource_vendor_id: Resource's vendor ID
            endpoint: API endpoint
            http_method: HTTP method
            ip_address: Request IP
            user_agent: User agent
            request_id: Request correlation ID
            message: Additional message

        Returns:
            Created audit log entry
        """
        log_entry = SecurityAuditLog(
            event_type=SecurityEventType.TENANT_VIOLATION,
            severity="WARNING",
            user_id=user_id,
            user_email=user_email,
            user_type=user_type,
            user_vendor_id=user_vendor_id,
            resource_vendor_id=resource_vendor_id,
            resource_type=resource_type,
            resource_id=resource_id,
            endpoint=endpoint,
            http_method=http_method,
            ip_address=ip_address,
            user_agent=user_agent,
            request_id=request_id,
            message=message
            or f"User from vendor {user_vendor_id} attempted to access "
            f"{resource_type}:{resource_id} from vendor {resource_vendor_id}",
        )

        db.add(log_entry)
        await db.commit()

        logger.warning(
            f"TENANT VIOLATION: user_id={user_id} (vendor={user_vendor_id}) "
            f"attempted to access {resource_type}:{resource_id} "
            f"(vendor={resource_vendor_id})",
            extra={
                "event_type": "TENANT_VIOLATION",
                "user_id": user_id,
                "user_vendor_id": user_vendor_id,
                "resource_vendor_id": resource_vendor_id,
                "resource_type": resource_type,
                "resource_id": resource_id,
            },
        )

        return log_entry

    async def log_tenant_context_missing(
        self,
        db: AsyncSession,
        user_id: int,
        user_email: str,
        user_type: str,
        endpoint: str,
        http_method: str,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
        request_id: Optional[str] = None,
    ) -> SecurityAuditLog:
        """
        Log missing tenant context for vendor user.

        This indicates a system error - vendor users should always have context.

        Args:
            db: Database session
            user_id: User ID
            user_email: User's email
            user_type: User's type
            endpoint: API endpoint
            http_method: HTTP method
            ip_address: Request IP
            user_agent: User agent
            request_id: Request correlation ID

        Returns:
            Created audit log entry
        """
        log_entry = SecurityAuditLog(
            event_type=SecurityEventType.TENANT_CONTEXT_MISSING,
            severity="CRITICAL",
            user_id=user_id,
            user_email=user_email,
            user_type=user_type,
            endpoint=endpoint,
            http_method=http_method,
            ip_address=ip_address,
            user_agent=user_agent,
            request_id=request_id,
            message=f"Tenant context missing for vendor user {user_id} ({user_type})",
        )

        db.add(log_entry)
        await db.commit()

        logger.critical(
            f"TENANT CONTEXT MISSING: user_id={user_id} ({user_type}) has no context",
            extra={
                "event_type": "TENANT_CONTEXT_MISSING",
                "user_id": user_id,
                "user_type": user_type,
                "severity": "CRITICAL",
            },
        )

        return log_entry

    async def log_suspended_vendor_access(
        self,
        db: AsyncSession,
        user_id: int,
        user_email: str,
        vendor_id: int,
        vendor_status: str,
        endpoint: str,
        http_method: str,
        ip_address: Optional[str] = None,
        user_agent: Optional[str] = None,
        request_id: Optional[str] = None,
    ) -> SecurityAuditLog:
        """
        Log access attempt by suspended vendor.

        Args:
            db: Database session
            user_id: User ID
            user_email: User's email
            vendor_id: Vendor ID
            vendor_status: Vendor status
            endpoint: API endpoint
            http_method: HTTP method
            ip_address: Request IP
            user_agent: User agent
            request_id: Request correlation ID

        Returns:
            Created audit log entry
        """
        log_entry = SecurityAuditLog(
            event_type=SecurityEventType.VENDOR_SUSPENDED_ACCESS,
            severity="WARNING",
            user_id=user_id,
            user_email=user_email,
            user_vendor_id=vendor_id,
            endpoint=endpoint,
            http_method=http_method,
            ip_address=ip_address,
            user_agent=user_agent,
            request_id=request_id,
            message=f"User {user_id} from {vendor_status} vendor {vendor_id} "
            f"attempted to access {endpoint}",
            extra_data={"vendor_status": vendor_status},
        )

        db.add(log_entry)
        await db.commit()

        logger.warning(
            f"SUSPENDED VENDOR ACCESS: user_id={user_id} vendor_id={vendor_id} "
            f"status={vendor_status}",
            extra={
                "event_type": "VENDOR_SUSPENDED_ACCESS",
                "user_id": user_id,
                "vendor_id": vendor_id,
                "vendor_status": vendor_status,
            },
        )

        return log_entry


# Global singleton instance
security_audit_service = SecurityAuditService()


def get_security_audit_service() -> SecurityAuditService:
    """Get the global security audit service instance"""
    return security_audit_service
