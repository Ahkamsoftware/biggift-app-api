from datetime import datetime
from typing import Optional, Any
from sqlalchemy import (
    Integer,
    String,
    Text,
    Enum as SAEnum,
    ForeignKey,
    DateTime,
    Index,
    JSON,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from app.core.db import Base
from app.audit.enums import AuditAction, AuditEntity


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=True, index=True
    )
    user_email: Mapped[str | None] = mapped_column(String(255), nullable=True)

    # Multi-tenant scoping
    vendor_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("vendors.id"), nullable=True, index=True
    )

    action: Mapped[AuditAction] = mapped_column(
        SAEnum(AuditAction), nullable=False, index=True
    )
    entity_type: Mapped[AuditEntity] = mapped_column(
        SAEnum(AuditEntity), nullable=False, index=True
    )
    entity_id: Mapped[str | None] = mapped_column(
        String(255), nullable=True
    )  # ID as string to handle flexible types

    # RBAC specific fields
    required_permission: Mapped[str | None] = mapped_column(String(100), nullable=True)
    user_permissions: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    resource_type: Mapped[str | None] = mapped_column(String(50), nullable=True)
    resource_id: Mapped[str | None] = mapped_column(String(100), nullable=True)

    # Technical metadata
    changes: Mapped[dict | None] = mapped_column(JSON, nullable=True)  # JSON diff
    endpoint: Mapped[str | None] = mapped_column(String(255), nullable=True)
    ip_address: Mapped[str | None] = mapped_column(String(50), nullable=True)
    user_agent: Mapped[str | None] = mapped_column(String(255), nullable=True)
    request_id: Mapped[str | None] = mapped_column(
        String(100), nullable=True, index=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False, index=True
    )

    # Relationships
    user = relationship("User", backref="audit_logs")

    # Additional indexes for common queries
    __table_args__ = (
        Index("ix_audit_logs_user_created", "user_id", "created_at"),
        Index("ix_audit_logs_action_created", "action", "created_at"),
        Index("ix_audit_logs_entity_created", "entity_type", "entity_id", "created_at"),
    )

    def __repr__(self) -> str:
        return f"<AuditLog id={self.id} action={self.action} entity={self.entity_type} user={self.user_id}>"
