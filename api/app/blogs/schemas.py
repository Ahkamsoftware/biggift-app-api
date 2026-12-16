"""
Blog Schemas

Pydantic models for blog multi-step creation, updates, and structured responses.
"""

from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, HttpUrl, Field, computed_field, ConfigDict
from app.blogs.enums import BlogTargetPage, BlogStatus
from app.core.pagination import PaginatedResponse
from app.core.url_safety import NonBlankTitle, SafeLink


class ContentBlockFull(BaseModel):
    """Schema for a single blog content block with internal value"""
    type: str = Field(..., description="heading | paragraph | image | list | quote")
    value: Any = Field(None, description="Internal value for content (hidden in step 1)")
    order: int = Field(..., ge=1)


class ContentBlockStructure(BaseModel):
    """Value-stripped schema for Step 1 response (Structure Only)"""
    type: str = Field(..., description="heading | paragraph | image | list | quote")
    order: int = Field(..., ge=1)


class BlogBase(BaseModel):
    """Base blog schema"""

    title: NonBlankTitle = Field(..., max_length=255)
    target_page: BlogTargetPage
    description: Optional[str] = None
    content_blocks: Optional[List[ContentBlockFull]] = None
    meta_description: Optional[str] = Field(None, max_length=160)
    redirect_url: SafeLink = None


class BlogCreateStep1(BlogBase):
    """Schema for Step 1 creation (Draft)"""
    pass


class BlogUpdateStep1(BaseModel):
    """Schema for Step 1 updates (Autosave)"""

    title: Optional[NonBlankTitle] = Field(None, max_length=255)
    target_page: Optional[BlogTargetPage] = None
    description: Optional[str] = None
    content_blocks: Optional[List[ContentBlockFull]] = None
    meta_description: Optional[str] = Field(None, max_length=160)
    redirect_url: SafeLink = None


class BlogUpdateStep2(BaseModel):
    """Schema for Step 2: Media uploads (Hero & Thumbnail)"""

    desktop_image_url: Optional[str] = Field(None, max_length=500)
    mobile_image_url: Optional[str] = Field(None, max_length=500)
    thumbnail_url: Optional[str] = Field(None, max_length=500)


class BlogUpdateStep3(BaseModel):
    """Schema for Step 3: Scheduling & Activation"""

    is_active: bool = False
    always_active: bool = False
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None


class BulkDeleteRequest(BaseModel):
    """Schema for bulk blog deletion"""
    ids: List[int]


class BulkStatusUpdateRequest(BaseModel):
    """Schema for bulk blog status update"""
    ids: List[int]
    is_active: bool


class BlogResponseStep1(BaseModel):
    """
    Step 1 Response: STRIPS values from content_blocks.
    Enforces 'Content Structure Only' requirement.
    """

    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    slug: str
    step: int
    status: BlogStatus
    created_at: datetime
    updated_at: datetime

    # Shadow fields (from model, used in computed fields)
    description: Optional[str] = Field(None, exclude=True)
    content_blocks: Optional[List[Dict[str, Any]]] = Field(None, exclude=True)
    redirect_url: Optional[str] = Field(None, exclude=True)

    @computed_field
    def content(self) -> Dict[str, Any]:
        """Returns ONLY structure of blocks"""
        blocks = getattr(self, "content_blocks", []) or []
        simplified = [
            {"type": b.get("type") if isinstance(b, dict) else b.type,
             "order": b.get("order") if isinstance(b, dict) else b.order}
            for b in sorted(blocks, key=lambda x: x.get("order", 0) if isinstance(x, dict) else x.order)
        ]
        return {
            "blocks": simplified,
            "description": getattr(self, "description", None),
            "cta_url": getattr(self, "redirect_url", None),
        }


class BlogResponseFull(BaseModel):
    """
    FULL Response: Includes values (Public API | Admin Step 2+).
    """

    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    slug: str
    step: int
    status: BlogStatus
    created_at: datetime
    updated_at: datetime

    # Shadow fields (from model, used in computed fields)
    description: Optional[str] = Field(None, exclude=True)
    content_blocks: Optional[List[Dict[str, Any]]] = Field(None, exclude=True)
    redirect_url: Optional[str] = Field(None, exclude=True)
    desktop_image_url: Optional[str] = Field(None, exclude=True)
    mobile_image_url: Optional[str] = Field(None, exclude=True)
    thumbnail_url: Optional[str] = Field(None, exclude=True)
    target_page: Optional[BlogTargetPage] = Field(None, exclude=True)
    meta_description: Optional[str] = Field(None, exclude=True)
    is_active: bool = Field(False, exclude=True)
    always_active: bool = Field(False, exclude=True)
    start_date: Optional[datetime] = Field(None, exclude=True)
    end_date: Optional[datetime] = Field(None, exclude=True)

    @computed_field
    def content(self) -> Dict[str, Any]:
        """Returns FULL content blocks with values"""
        blocks = getattr(self, "content_blocks", []) or []
        sorted_blocks = sorted(
            [b if isinstance(b, dict) else b.model_dump() for b in blocks],
            key=lambda x: x.get("order", 0)
        )
        return {
            "blocks": sorted_blocks,
            "description": getattr(self, "description", None),
            "cta_url": getattr(self, "redirect_url", None),
        }

    @computed_field
    def media(self) -> Dict[str, str | None]:
        return {
            "desktop_banner": getattr(self, "desktop_image_url", None),
            "mobile_banner": getattr(self, "mobile_image_url", None),
            "thumbnail": getattr(self, "thumbnail_url", None),
        }

    @computed_field
    def target(self) -> Dict[str, Any]:
        return {
            "page": getattr(self, "target_page", None),
        }

    @computed_field
    def seo(self) -> Dict[str, str | None]:
        return {
            "meta_description": getattr(self, "meta_description", None),
        }

    @computed_field
    def schedule(self) -> Dict[str, Any]:
        return {
            "is_active": getattr(self, "is_active", False),
            "always_active": getattr(self, "always_active", False),
            "start_date": getattr(self, "start_date", None),
            "end_date": getattr(self, "end_date", None),
        }


class BlogPaginationResponse(PaginatedResponse[BlogResponseFull]):
    """Standardized paginated list response for blogs"""
    pass
