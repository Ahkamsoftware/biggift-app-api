"""
CMS Domain Models
"""

from datetime import datetime
from decimal import Decimal
from typing import Optional, List
from sqlalchemy import (
    Integer,
    String,
    Boolean,
    DateTime,
    Text,
    ForeignKey,
    Enum as SAEnum,
    JSON,
    Index,
    UniqueConstraint,
    Numeric,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func
from app.core.db import Base
from app.cms.enums import (
    ContentStatus,
    ContentType,
    MediaStatus,
    MediaType,
    LeadStatus,
    LeadEnquiryStatus,
    LeadEnquiryType,
)


class Content(Base):
    """
    Main Content Entity.
    Supports banners, blogs, case studies, catalogues, and static pages.
    """

    __tablename__ = "cms_content"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # Content Identification
    content_type: Mapped[ContentType] = mapped_column(
        SAEnum(ContentType), nullable=False, index=True
    )
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    slug: Mapped[str] = mapped_column(
        String(255), unique=True, nullable=False, index=True
    )

    # Content Body
    content: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    excerpt: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)

    # Lifecycle State
    status: Mapped[ContentStatus] = mapped_column(
        SAEnum(ContentStatus), nullable=False, default=ContentStatus.DRAFT, index=True
    )

    # SEO Fields
    meta_title: Mapped[Optional[str]] = mapped_column(String(70), nullable=True)
    meta_description: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    canonical_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)

    # Open Graph (Social Media)
    og_title: Mapped[Optional[str]] = mapped_column(String(60), nullable=True)
    og_description: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    og_image_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)

    # Scheduling
    scheduled_publish_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime, nullable=True, index=True
    )
    scheduled_unpublish_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime, nullable=True, index=True
    )
    is_always_active: Mapped[bool] = mapped_column(Boolean, default=True)

    # Publishing Metadata
    published_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    unpublished_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    unpublish_reason: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Versioning
    version: Mapped[int] = mapped_column(Integer, default=1)

    # Ownership & Audit
    created_by: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=False, index=True
    )
    updated_by: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=True
    )
    reviewed_by: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=True
    )
    published_by: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=True
    )

    # Review Metadata
    review_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    rejection_reason: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Analytics & Engagement
    click_count: Mapped[int] = mapped_column(Integer, default=0)
    view_count: Mapped[int] = mapped_column(Integer, default=0)

    # Multi-section Content (for Blogs/Case Studies)
    sections: Mapped[Optional[list]] = mapped_column(
        JSON, nullable=True, default=list
    )  # List of dicts: {"type": "text/image/feature", "data": {...}}

    # Additional Metadata (flexible JSON)
    extra_metadata: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now()
    )

    # Relationships
    versions: Mapped[List["ContentVersion"]] = relationship(
        "ContentVersion", back_populates="content", cascade="all, delete-orphan"
    )
    media_associations: Mapped[List["ContentMedia"]] = relationship(
        "ContentMedia", back_populates="content", cascade="all, delete-orphan"
    )
    visibility_rules: Mapped[List["ContentVisibility"]] = relationship(
        "ContentVisibility", back_populates="content", cascade="all, delete-orphan"
    )
    leads: Mapped[List["Lead"]] = relationship("Lead", back_populates="content")

    def __repr__(self) -> str:
        return f"<Content id={self.id} type={self.content_type} title={self.title} status={self.status}>"


class ContentVersion(Base):
    """
    Immutable snapshots of content for versioning and rollback.
    """

    __tablename__ = "cms_content_versions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    content_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("cms_content.id"), nullable=False, index=True
    )
    version: Mapped[int] = mapped_column(Integer, nullable=False)

    # Snapshot Data (full content at time of publish)
    snapshot_data: Mapped[dict] = mapped_column(JSON, nullable=False)

    # Version Metadata
    published_by: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=False
    )
    published_at: Mapped[datetime] = mapped_column(DateTime, nullable=False)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )

    # Relationships
    content: Mapped["Content"] = relationship("Content", back_populates="versions")

    __table_args__ = (
        UniqueConstraint("content_id", "version", name="uq_content_version"),
        Index("ix_content_versions_content_id_version", "content_id", "version"),
    )

    def __repr__(self) -> str:
        return f"<ContentVersion content_id={self.content_id} version={self.version}>"


class Media(Base):
    """
    Media assets (images, PDFs, videos) with variant support.
    """

    __tablename__ = "cms_media"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # Media Identification
    media_type: Mapped[MediaType] = mapped_column(
        SAEnum(MediaType), nullable=False, index=True
    )
    filename: Mapped[str] = mapped_column(String(255), nullable=False)
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)

    # Storage
    file_path: Mapped[str] = mapped_column(String(500), nullable=False)
    file_size: Mapped[int] = mapped_column(Integer, nullable=False)  # bytes
    mime_type: Mapped[str] = mapped_column(String(100), nullable=False)

    # Image Metadata (for images only)
    width: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    height: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    # Lifecycle
    status: Mapped[MediaStatus] = mapped_column(
        SAEnum(MediaStatus), nullable=False, default=MediaStatus.ACTIVE, index=True
    )

    # Variants (for responsive images)
    variants: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    # Example: {"large": "/path/large.jpg", "medium": "/path/medium.jpg", ...}

    # Ownership
    uploaded_by: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=False, index=True
    )

    # Metadata
    alt_text: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    caption: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    extra_metadata: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now()
    )
    deleted_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)

    # Relationships
    content_associations: Mapped[List["ContentMedia"]] = relationship(
        "ContentMedia", back_populates="media"
    )

    def __repr__(self) -> str:
        return f"<Media id={self.id} type={self.media_type} filename={self.filename}>"


class ContentMedia(Base):
    """
    Junction table linking content to media (many-to-many).
    """

    __tablename__ = "cms_content_media"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    content_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("cms_content.id"), nullable=False, index=True
    )
    media_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("cms_media.id"), nullable=False, index=True
    )

    # Media Role
    role: Mapped[str] = mapped_column(
        String(50), nullable=False, default="attachment"
    )  # featured, thumbnail, attachment, gallery
    display_order: Mapped[int] = mapped_column(Integer, default=0)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )

    # Relationships
    content: Mapped["Content"] = relationship(
        "Content", back_populates="media_associations"
    )
    media: Mapped["Media"] = relationship(
        "Media", back_populates="content_associations"
    )

    __table_args__ = (
        UniqueConstraint(
            "content_id", "media_id", "role", name="uq_content_media_role"
        ),
    )

    def __repr__(self) -> str:
        return f"<ContentMedia content_id={self.content_id} media_id={self.media_id} role={self.role}>"


class ContentVisibility(Base):
    """
    Tenant-aware content visibility rules.
    """

    __tablename__ = "cms_content_visibility"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    content_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("cms_content.id"), nullable=False, index=True
    )

    # Visibility Targeting
    is_public: Mapped[bool] = mapped_column(Boolean, default=True)
    tenant_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("vendors.id"), nullable=True, index=True
    )  # NULL = global, specific ID = vendor-specific

    # Segment Targeting (flexible JSON)
    segment_criteria: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    # Example: {"region": "India", "customer_type": "enterprise"}

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )

    # Relationships
    content: Mapped["Content"] = relationship(
        "Content", back_populates="visibility_rules"
    )

    def __repr__(self) -> str:
        return f"<ContentVisibility content_id={self.content_id} is_public={self.is_public}>"


class Lead(Base):
    """
    Lead capture from content downloads and enquiries.
    """

    __tablename__ = "cms_leads"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # Source
    source: Mapped[str] = mapped_column(
        String(100), nullable=False, index=True
    )  # catalogue_download, blog_subscribe, contact_form
    content_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("cms_content.id"), nullable=True, index=True
    )

    # User Association (if logged in)
    user_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=True, index=True
    )

    # Lead Data
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    email: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    phone: Mapped[str] = mapped_column(String(20), nullable=False)
    company: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    designation: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Consent & Privacy
    consent_given: Mapped[bool] = mapped_column(Boolean, nullable=False)

    # Tracking
    ip_address: Mapped[Optional[str]] = mapped_column(String(45), nullable=True)
    user_agent: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    referrer: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)

    # UTM Parameters
    utm_source: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    utm_medium: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    utm_campaign: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    utm_term: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    utm_content: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)

    # Lead Enrichment
    lead_score: Mapped[int] = mapped_column(Integer, default=0)
    enrichment_data: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    # Example: {"company_size": "500-1000", "industry": "IT"}

    # Additional Metadata (flexible JSON)
    extra_metadata: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)

    # Lifecycle
    status: Mapped[LeadStatus] = mapped_column(
        SAEnum(LeadStatus), nullable=False, default=LeadStatus.NEW, index=True
    )

    # Assignment
    assigned_to: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=True, index=True
    )

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False, index=True
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now()
    )

    # Relationships
    content: Mapped[Optional["Content"]] = relationship(
        "Content", back_populates="leads"
    )
    enquiries: Mapped[List["LeadEnquiry"]] = relationship("LeadEnquiry", back_populates="lead")

    __table_args__ = (Index("ix_leads_email_created_at", "email", "created_at"),)

    def __repr__(self) -> str:
        return f"<Lead id={self.id} email={self.email} status={self.status}>"


class LeadEnquiry(Base):
    """
    Active enquiries from leads (quote requests, bulk orders, etc.).
    """

    __tablename__ = "cms_enquiries"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    lead_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("cms_leads.id"), nullable=False, index=True
    )

    # Enquiry Details
    enquiry_type: Mapped[LeadEnquiryType] = mapped_column(
        SAEnum(LeadEnquiryType, name="enquirytype"), nullable=False, index=True
    )
    subject: Mapped[str] = mapped_column(String(255), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)

    # Business Details
    budget_range: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    # Example: "500000-1000000" (INR)
    timeline: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    # Required delivery date

    # Attachments (file paths)
    attachments: Mapped[Optional[list]] = mapped_column(JSON, nullable=True)

    # Lifecycle
    status: Mapped[LeadEnquiryStatus] = mapped_column(
        SAEnum(LeadEnquiryStatus, name="enquirystatus"), nullable=False, default=LeadEnquiryStatus.NEW, index=True
    )

    # Assignment
    assigned_to: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=True, index=True
    )

    # Response Tracking
    response_count: Mapped[int] = mapped_column(Integer, default=0)
    last_response_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime, nullable=True
    )

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False, index=True
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now()
    )

    # Relationships
    lead: Mapped["Lead"] = relationship("Lead", back_populates="enquiries")

    def __repr__(self) -> str:
        return f"<LeadEnquiry id={self.id} type={self.enquiry_type} status={self.status}>"
