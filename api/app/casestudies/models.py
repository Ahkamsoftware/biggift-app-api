from datetime import datetime
from typing import Optional, List
from sqlalchemy import (
    Integer,
    String,
    Boolean,
    DateTime,
    Text,
    ForeignKey,
    Enum as SAEnum,
    Numeric,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.core.db import Base
from app.casestudies.enums import CaseStudyStatus


class CaseStudy(Base):
    """
    Case Study Model
    ================
    Represents a rich storytelling entity with structured client info and business outcomes.
    Aligned with the UI form for strict data integrity.
    """

    __tablename__ = "case_studies"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # Basic Info (Source of Truth)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    slug: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    status: Mapped[CaseStudyStatus] = mapped_column(
        SAEnum(CaseStudyStatus, native_enum=False, length=50),
        default=CaseStudyStatus.DRAFT,
        index=True,
    )
    is_featured: Mapped[bool] = mapped_column(Boolean, default=False, index=True)
    views: Mapped[int] = mapped_column(Integer, default=0, index=True)

    # Client Info (Grouped logically in UI)
    client_name: Mapped[str] = mapped_column(String(255), nullable=False)
    industry: Mapped[str] = mapped_column(String(100), nullable=False)
    employee_count: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    position: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)  # e.g., CTO
    author_name: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)

    # Business Overview & Financials
    duration: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)  # e.g., "3 months"
    budget: Mapped[Optional[float]] = mapped_column(Numeric(precision=15, scale=2), nullable=True)
    published_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True, index=True)

    # Core Content (Structured fields replacing loosely typed JSON blocks)
    challenge: Mapped[str] = mapped_column(Text, nullable=False)
    solution: Mapped[str] = mapped_column(Text, nullable=False)
    result: Mapped[str] = mapped_column(Text, nullable=False)
    
    # Implementation (Optional deep-dive fields)
    implementation_process: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    implementation_details: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    
    # Highlights (Parsed into a list for JSONB storage, max 4 items)
    highlights: Mapped[list] = mapped_column(JSONB, default=list, nullable=False)

    # SEO Metadata
    meta_description: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)

    # Media Asset URLs (Managed via Cloudinary)
    desktop_banner_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    mobile_banner_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    thumbnail_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    
    # Legacy / Extensibility (Optional additional blocks)
    # Kept for future-proofing, but not currently used in primary UI
    content_blocks: Mapped[list] = mapped_column(JSONB, default=list, nullable=False)
    
    # Audit & Soft Delete
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), onupdate=func.now())
    
    created_by_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id"), nullable=False)
    updated_by_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("users.id"), nullable=True)

    is_deleted: Mapped[bool] = mapped_column(Boolean, default=False, index=True)
    deleted_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)

    # Relationships
    created_by = relationship("User", foreign_keys=[created_by_id])
    updated_by = relationship("User", foreign_keys=[updated_by_id])

    def __repr__(self) -> str:
        return f"<CaseStudy id={self.id} title={self.title} status={self.status}>"
