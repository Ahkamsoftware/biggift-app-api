"""
Blog Models

Database models for blog content management with multi-step workflow.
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
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column
from sqlalchemy.sql import func
from app.core.db import Base
from app.blogs.enums import BlogTargetPage, BlogStatus


class Blog(Base):
    """
    Blog Content Model
    Supports Step 1-3 workflow, rich content blocks, and scheduling.
    """

    __tablename__ = "blogs"

    # Primary key
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # STEP 1: Content & Targeting
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    slug: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    target_page: Mapped[BlogTargetPage] = mapped_column(
        SAEnum(BlogTargetPage, values_callable=lambda x: [e.value for e in x]),
        nullable=False,
        index=True,
    )
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    content_blocks: Mapped[list[dict] | None] = mapped_column(JSONB, nullable=True) # Array of {type, value, order}
    meta_description: Mapped[str | None] = mapped_column(String(160), nullable=True)
    redirect_url: Mapped[str | None] = mapped_column(String(500), nullable=True)

    # STEP 2: Media
    desktop_image_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    mobile_image_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    thumbnail_url: Mapped[str | None] = mapped_column(String(500), nullable=True)

    # STEP 3: Schedule & Settings
    is_active: Mapped[bool] = mapped_column(Boolean, default=False, index=True)
    always_active: Mapped[bool] = mapped_column(Boolean, default=False)
    start_date: Mapped[datetime | None] = mapped_column(DateTime, nullable=True, index=True)
    end_date: Mapped[datetime | None] = mapped_column(DateTime, nullable=True, index=True)

    # Workflow Status
    step: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    status: Mapped[BlogStatus] = mapped_column(
        SAEnum(BlogStatus, values_callable=lambda x: [e.value for e in x]),
        nullable=False,
        default=BlogStatus.DRAFT,
        index=True,
    )
    views: Mapped[int] = mapped_column(Integer, default=0, nullable=False, index=True)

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
        Index("ix_blogs_active_schedule", "is_active", "start_date", "end_date"),
        Index("ix_blogs_target_active", "target_page", "is_active"),
    )

    def __repr__(self) -> str:
        return f"<Blog id={self.id} title={self.title} status={self.status}>"
