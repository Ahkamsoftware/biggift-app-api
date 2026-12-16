"""
Banner Schemas

Pydantic schemas for multi-step banner creation, updates, and structured responses.
"""

from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field, ConfigDict, computed_field, field_validator

from app.banners.enums import BannerStatus, TargetPage
from app.core.pagination import PaginatedResponse
from app.core.url_safety import NonBlankTitle, SafeLink


class BannerBase(BaseModel):
    """Base schema for banner attributes"""
    title: NonBlankTitle = Field(..., max_length=200, description="Banner title (required)")
    target_page: TargetPage = Field(..., description="Enum: home, product, category, etc.")
    description: Optional[str] = Field(None, description="Detailed banner description")
    meta_description: Optional[str] = Field(None, max_length=500, description="SEO meta description snippet")
    redirect_url: SafeLink = Field(None, max_length=500, description="CTA or link URL")


class BannerCreateStep1(BannerBase):
    """Schema for Step 1: Content & Targeting creation"""
    pass


class BannerUpdateStep1(BaseModel):
    """Schema for Step 1: Content & Targeting updates (autosave)"""
    title: Optional[NonBlankTitle] = Field(None, max_length=200)
    target_page: Optional[TargetPage] = None
    description: Optional[str] = None
    meta_description: Optional[str] = None
    redirect_url: SafeLink = Field(None, max_length=500)


class BannerUpdateStep2(BaseModel):
    """Schema for Step 2: Media Upload updates"""
    desktop_image_url: str = Field(..., description="Full URL for desktop image")
    mobile_image_url: str = Field(..., description="Full URL for mobile image")


class BannerUpdateStep3(BaseModel):
    """Schema for Step 3: Schedule & Settings updates"""
    is_active: bool = Field(False, description="Enable or disable banner visibility")
    always_active: bool = Field(False, description="Banner remains active without end date")
    start_date: Optional[datetime] = Field(None, description="Banner start date (naive UTC)")
    end_date: Optional[datetime] = Field(None, description="Banner end date (must be > start_date)")

    @field_validator("end_date")
    @classmethod
    def validate_dates(cls, v: Optional[datetime], info: Any) -> Optional[datetime]:
        start_date = info.data.get("start_date")
        if v and start_date and v <= start_date:
            raise ValueError("end_date must be greater than start_date")
        return v


# --- Nested Response Components ---

class BannerContentResp(BaseModel):
    description: Optional[str]
    cta_url: Optional[str]


class BannerMediaResp(BaseModel):
    desktop: Optional[str]
    mobile: Optional[str]


class BannerTargetResp(BaseModel):
    page: TargetPage


class BannerSEOResp(BaseModel):
    meta_description: Optional[str]


class BannerScheduleResp(BaseModel):
    is_active: bool
    always_active: bool
    start_date: Optional[datetime]
    end_date: Optional[datetime]


class BannerResponse(BaseModel):
    """
    Final Grouped Response Schema (Frontend-First)
    Maps DB model to nested logical objects.
    """
    id: int
    title: str
    step: int
    status: BannerStatus

    @computed_field
    @property
    def content(self) -> BannerContentResp:
        return BannerContentResp(
            description=self.description,
            cta_url=self.redirect_url
        )

    @computed_field
    @property
    def media(self) -> BannerMediaResp:
        return BannerMediaResp(
            desktop=self.desktop_image_url,
            mobile=self.mobile_image_url
        )

    @computed_field
    @property
    def target(self) -> BannerTargetResp:
        return BannerTargetResp(page=self.target_page)

    @computed_field
    @property
    def seo(self) -> BannerSEOResp:
        return BannerSEOResp(meta_description=self.meta_description)

    @computed_field
    @property
    def schedule(self) -> BannerScheduleResp:
        return BannerScheduleResp(
            is_active=self.is_active,
            always_active=self.always_active,
            start_date=self.start_date,
            end_date=self.end_date
        )

    clicks: int
    impressions: int
    position: int

    # Legacy attributes for computed logic (omitted in final structured response)
    description: Optional[str]
    redirect_url: Optional[str]
    desktop_image_url: Optional[str]
    mobile_image_url: Optional[str]
    target_page: TargetPage
    meta_description: Optional[str]
    is_active: bool
    always_active: bool
    start_date: Optional[datetime]
    end_date: Optional[datetime]

    model_config = ConfigDict(from_attributes=True)


class BannerPaginationResponse(PaginatedResponse[BannerResponse]):
    """Standardized paginated list response for banners"""
    pass


class BulkDeleteRequest(BaseModel):
    """Request schema for deleting multiple banners"""
    ids: List[int] = Field(..., min_length=1)


class BulkStatusUpdateRequest(BaseModel):
    """Request schema for updating status of multiple banners"""
    ids: List[int] = Field(..., min_length=1)
    is_active: bool
