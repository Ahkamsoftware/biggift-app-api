from datetime import datetime
from enum import Enum
from typing import Optional
from sqlalchemy import (
    Integer,
    String,
    Boolean,
    DateTime,
    Text,
    ForeignKey,
    JSON,
    Enum as SAEnum,
    Index,
)
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.sql import func
from app.core.db import Base


class BulkImportStatus(str, Enum):
    PENDING = "PENDING"
    PROCESSING = "PROCESSING"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"


class BulkImport(Base):
    """
    Tracks asynchronous bulk import tasks (CSV uploads).
    """

    __tablename__ = "bulk_imports"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    vendor_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("vendors.id"), nullable=False, index=True
    )
    actor_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=False
    )

    resource_type: Mapped[str] = mapped_column(
        String(50), nullable=False
    )  # e.g., "EMPLOYEE"
    status: Mapped[BulkImportStatus] = mapped_column(
        SAEnum(BulkImportStatus),
        nullable=False,
        default=BulkImportStatus.PENDING,
        index=True,
    )

    total_rows: Mapped[int] = mapped_column(Integer, default=0)
    processed_rows: Mapped[int] = mapped_column(Integer, default=0)
    success_count: Mapped[int] = mapped_column(Integer, default=0)
    error_count: Mapped[int] = mapped_column(Integer, default=0)

    error_log: Mapped[dict | None] = mapped_column(
        JSON, nullable=True
    )  # Detailed row-wise errors
    file_path: Mapped[str | None] = mapped_column(String(255), nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now()
    )

    def __repr__(self) -> str:
        return f"<BulkImport id={self.id} resource={self.resource_type} status={self.status}>"
