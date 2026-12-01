"""
Banner Models

Database models for promotional banner management with multi-step workflow.
"""

from datetime import datetime
from typing import Optional
from sqlalchemy import (
    Integer,
    String,
    Boolean,
    DateTime,
    Text,
    ForeignKey,
    Enum as SAEnum,
    Index,
)
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.sql import func
from app.core.db import Base
from app.banners.enums import TargetPage, BannerStatus


class Banner(Base):
    """
    Promotional Banner Model
    Supports Step 1-3 workflow, scheduling, and soft delete.
    """

    __tablename__ = "banners"

    # Primary key
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # STEP 1: Content & Targeting
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    target_page: Mapped[TargetPage] = mapped_column(
        SAEnum(TargetPage, values_callable=lambda x: [e.value for e in x]),
        nullable=False,
        index=True,
    )
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    meta_description: Mapped[str | None] = mapped_column(String(500), nullable=True)
    redirect_url: Mapped[str | None] = mapped_column(String(500), nullable=True)

    # STEP 2: Media
    desktop_image_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    mobile_image_url: Mapped[str | None] = mapped_column(String(500), nullable=True)

    # STEP 3: Schedule & Settings
    is_active: Mapped[bool] = mapped_column(Boolean, default=False, index=True)
    always_active: Mapped[bool] = mapped_column(Boolean, default=False)
    start_date: Mapped[datetime | None] = mapped_column(DateTime, nullable=True, index=True)
    end_date: Mapped[datetime | None] = mapped_column(DateTime, nullable=True, index=True)

    # Analytics & Ordering
    clicks: Mapped[int] = mapped_column(Integer, default=0, server_default="0", nullable=False)
    impressions: Mapped[int] = mapped_column(Integer, default=0, server_default="0", nullable=False)
    position: Mapped[int] = mapped_column(Integer, default=1, server_default="1", nullable=False)

    # Workflow Status
    step: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    status: Mapped[BannerStatus] = mapped_column(
        SAEnum(BannerStatus, values_callable=lambda x: [e.value for e in x]),
        nullable=False,
        default=BannerStatus.DRAFT,
        index=True,
    )

    # Audit
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now(), nullable=False
    )
    created_by_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    updated_by_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )

    # Soft Delete
    is_deleted: Mapped[bool] = mapped_column(Boolean, default=False, index=True)
    deleted_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    # Composite Indexes for efficient querying
    __table_args__ = (
        Index("ix_banners_active_schedule", "is_active", "start_date", "end_date"),
        Index("ix_banners_target_active", "target_page", "is_active"),
    )

    def __repr__(self) -> str:
        return f"<Banner id={self.id} title={self.title} status={self.status}>"
