from datetime import datetime
from typing import Optional, Dict, Any
from enum import Enum as PyEnum
from sqlalchemy import Integer, String, Boolean, DateTime, Text, JSON, Enum as SAEnum
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.sql import func
from app.core.db import Base


class SystemSetting(Base):
    """
    Database-backed configuration for platform-wide settings (SMTP, Security, etc.)
    """

    __tablename__ = "system_settings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    key: Mapped[str] = mapped_column(
        String(100), unique=True, index=True, nullable=False
    )
    value: Mapped[dict | list | str | int | float | bool] = mapped_column(
        JSON, nullable=False
    )
    group: Mapped[str] = mapped_column(
        String(50), index=True, nullable=False
    )  # e.g. 'SMTP', 'SECURITY'
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_secret: Mapped[bool] = mapped_column(Boolean, default=False)

    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now()
    )

    def __repr__(self) -> str:
        return f"<SystemSetting key={self.key} group={self.group}>"


class SystemSettingAudit(Base):
    """
    Audit log for system setting changes.
    """

    __tablename__ = "system_setting_audits"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    setting_id: Mapped[int] = mapped_column(Integer, index=True, nullable=False)
    key: Mapped[str] = mapped_column(String(100), index=True, nullable=False)
    old_value: Mapped[dict | list | str | int | float | bool | None] = mapped_column(
        JSON, nullable=True
    )
    new_value: Mapped[dict | list | str | int | float | bool] = mapped_column(
        JSON, nullable=False
    )
    changed_by: Mapped[int] = mapped_column(Integer, index=True, nullable=False)
    ip_address: Mapped[str | None] = mapped_column(String(45), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )

    def __repr__(self) -> str:
        return f"<SystemSettingAudit key={self.key} changed_by={self.changed_by}>"

class TaskStatus(str, PyEnum):
    PENDING = "PENDING"
    PROCESSING = "PROCESSING"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"


class TaskType(str, PyEnum):
    CATALOG_PDF = "CATALOG_PDF"
    VISUAL_PROOF = "VISUAL_PROOF"
    DATA_EXPORT = "DATA_EXPORT"


class SystemTask(Base):
    """
    Generic tracker for long-running asynchronous tasks.
    """

    __tablename__ = "system_tasks"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    task_id: Mapped[str] = mapped_column(
        String(255), unique=True, index=True, nullable=False
    )
    task_type: Mapped[TaskType] = mapped_column(
        SAEnum(TaskType), nullable=False, index=True
    )
    status: Mapped[TaskStatus] = mapped_column(
        SAEnum(TaskStatus), nullable=False, default=TaskStatus.PENDING, index=True
    )

    # Association (optional)
    user_id: Mapped[Optional[int]] = mapped_column(Integer, index=True, nullable=True)
    
    # Results & Errors
    result_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    error_message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    
    # Metadata for the specific task (ids, filters, etc.)
    metadata_json: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now()
    )

    def __repr__(self) -> str:
        return f"<SystemTask id={self.id} type={self.task_type} status={self.status}>"
