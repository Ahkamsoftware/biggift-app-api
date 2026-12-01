"""
CMS Schemas (Pydantic)
Request/Response models for CMS API
"""

from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field, validator

from app.cms.enums import (
    ContentStatus,
    ContentType,
    MediaStatus,
    MediaType,
    LeadStatus,
    LeadEnquiryStatus,
    LeadEnquiryType,
)


# ============================================================================
# Content Schemas
# ============================================================================


class ContentBase(BaseModel):
    """Base content schema"""

    content_type: ContentType
    title: str = Field(..., min_length=1, max_length=255)
    slug: str = Field(..., min_length=1, max_length=255)
    content: Optional[str] = None
    excerpt: Optional[str] = Field(None, max_length=500)
    meta_title: Optional[str] = Field(None, max_length=70)
    meta_description: Optional[str] = Field(None, max_length=200)
    og_title: Optional[str] = Field(None, max_length=60)
    og_description: Optional[str] = Field(None, max_length=200)
    og_image_url: Optional[str] = None
    is_always_active: bool = True
    extra_metadata: Optional[Dict[str, Any]] = None


class ContentCreate(ContentBase):
    """Schema for creating content"""

    pass


class ContentUpdate(BaseModel):
    """Schema for updating content"""

    title: Optional[str] = Field(None, min_length=1, max_length=255)
    content: Optional[str] = None
    excerpt: Optional[str] = Field(None, max_length=500)
    meta_title: Optional[str] = Field(None, max_length=70)
    meta_description: Optional[str] = Field(None, max_length=200)
    og_title: Optional[str] = Field(None, max_length=60)
    og_description: Optional[str] = Field(None, max_length=200)
    og_image_url: Optional[str] = None
    is_always_active: Optional[bool] = None
    extra_metadata: Optional[Dict[str, Any]] = None


class ContentPublish(BaseModel):
    """Schema for publishing content"""

    scheduled_at: Optional[datetime] = None


class ContentReject(BaseModel):
    """Schema for rejecting content"""

    reason: str = Field(..., min_length=1)


class ContentUnpublish(BaseModel):
    """Schema for unpublishing content"""

    reason: str = Field(..., min_length=1)


class ContentResponse(ContentBase):
    """Schema for content response"""

    id: int
    status: ContentStatus
    canonical_url: Optional[str]
    scheduled_publish_at: Optional[datetime]
    scheduled_unpublish_at: Optional[datetime]
    published_at: Optional[datetime]
    unpublished_at: Optional[datetime]
    version: int
    created_by: int
    updated_by: Optional[int]
    reviewed_by: Optional[int]
    published_by: Optional[int]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class ContentVersionResponse(BaseModel):
    """Schema for content version response"""

    id: int
    content_id: int
    version: int
    snapshot_data: Dict[str, Any]
    published_by: int
    published_at: datetime
    created_at: datetime

    class Config:
        from_attributes = True


# ============================================================================
# Media Schemas
# ============================================================================


class MediaUpload(BaseModel):
    """Schema for media upload"""

    alt_text: Optional[str] = Field(None, max_length=255)
    caption: Optional[str] = None


class MediaResponse(BaseModel):
    """Schema for media response"""

    id: int
    media_type: MediaType
    filename: str
    original_filename: str
    file_path: str
    file_size: int
    mime_type: str
    width: Optional[int]
    height: Optional[int]
    status: MediaStatus
    variants: Optional[Dict[str, str]]
    uploaded_by: int
    alt_text: Optional[str]
    caption: Optional[str]
    extra_metadata: Optional[Dict[str, Any]]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class ContentMediaAttach(BaseModel):
    """Schema for attaching media to content"""

    media_id: int
    role: str = Field("attachment", pattern="^(featured|thumbnail|attachment|gallery)$")
    display_order: int = 0


# ============================================================================
# Lead Schemas
# ============================================================================


class LeadCapture(BaseModel):
    """Schema for capturing lead"""

    source: str = Field(..., min_length=1, max_length=100)
    content_id: Optional[int] = None
    name: str = Field(..., min_length=2, max_length=255)
    email: str = Field(..., max_length=255)
    phone: str = Field(..., max_length=20)
    company: Optional[str] = Field(None, max_length=255)
    designation: Optional[str] = Field(None, max_length=100)
    message: Optional[str] = None
    consent_given: bool = Field(..., description="GDPR consent required")
    utm_source: Optional[str] = Field(None, max_length=100)
    utm_medium: Optional[str] = Field(None, max_length=100)
    utm_campaign: Optional[str] = Field(None, max_length=100)
    utm_term: Optional[str] = Field(None, max_length=100)
    utm_content: Optional[str] = Field(None, max_length=100)

    @validator("email")
    def validate_email(cls, v):
        import re

        pattern = r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$"
        if not re.match(pattern, v):
            raise ValueError("Invalid email format")
        return v.lower()

    @validator("phone")
    def validate_phone(cls, v):
        import re

        cleaned = v.replace(" ", "").replace("-", "")
        pattern = r"^(\+\d{1,3}[- ]?)?\d{10}$"
        if not re.match(pattern, cleaned):
            raise ValueError("Invalid phone format")
        return cleaned


class LeadResponse(BaseModel):
    """Schema for lead response"""

    id: int
    source: str
    content_id: Optional[int]
    user_id: Optional[int]
    name: str
    email: str
    phone: str
    company: Optional[str]
    designation: Optional[str]
    message: Optional[str]
    consent_given: bool
    lead_score: int
    status: LeadStatus
    assigned_to: Optional[int]
    extra_metadata: Optional[Dict[str, Any]]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class LeadAssign(BaseModel):
    """Schema for assigning lead"""

    assignee_id: int


class LeadStatusUpdate(BaseModel):
    """Schema for updating lead status"""

    status: LeadStatus


class LeadConversionResponse(BaseModel):
    """Response after converting a lead to user."""

    lead_id: int
    user_id: int
    email: str
    temporary_password: Optional[str] = None
    message: str


# ============================================================================
# Lead Enquiry Schemas
# ============================================================================


class LeadEnquiryCreate(BaseModel):
    """Schema for creating lead enquiry"""

    lead_id: int
    enquiry_type: LeadEnquiryType
    subject: str = Field(..., min_length=1, max_length=255)
    message: str = Field(..., min_length=1)
    budget_range: Optional[str] = Field(None, max_length=50)
    timeline: Optional[datetime] = None
    attachments: Optional[List[str]] = None


class LeadEnquiryResponse(BaseModel):
    """Schema for lead enquiry response"""

    id: int
    lead_id: int
    enquiry_type: LeadEnquiryType
    subject: str
    message: str
    budget_range: Optional[str]
    timeline: Optional[datetime]
    attachments: Optional[List[str]]
    status: LeadEnquiryStatus
    assigned_to: Optional[int]
    response_count: int
    last_response_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class LeadEnquiryAssign(BaseModel):
    """Schema for assigning lead enquiry"""

    assignee_id: int


class LeadEnquiryStatusUpdate(BaseModel):
    """Schema for updating lead enquiry status"""

    status: LeadEnquiryStatus
