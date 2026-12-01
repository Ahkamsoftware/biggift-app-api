"""
Theme Pydantic Schemas

Request/response schemas for theme API endpoints.
"""

from pydantic import BaseModel, Field, validator
from typing import Optional, List
from decimal import Decimal
from datetime import datetime

from app.themes.enums import (
    ThemeStatus,
    ThemeType,
    ThemeVisibility,
    ProductSelectionMode,
    KitStatus,
)


# Theme Schemas


class ThemeProductCreate(BaseModel):
    """Schema for adding product to theme."""

    product_id: int
    display_order: int = 0


class ThemeCreate(BaseModel):
    """Schema for creating a new theme."""

    theme_type: ThemeType
    vendor_id: Optional[int] = None
    title: str = Field(..., min_length=1, max_length=200)
    description: str = Field(..., min_length=1)
    slug: str = Field(..., min_length=1, max_length=250)

    # SEO Fields
    meta_description: Optional[str] = Field(None, max_length=300)
    meta_keywords: Optional[str] = Field(None, max_length=500)
    og_image_url: Optional[str] = None

    # Product Selection
    selection_mode: ProductSelectionMode = ProductSelectionMode.MANUAL
    category_id: Optional[int] = None
    subcategory_id: Optional[int] = None

    # Campaign Fields
    campaign_start_date: Optional[datetime] = None
    campaign_end_date: Optional[datetime] = None

    # Display
    banner_image_url: Optional[str] = None
    is_featured: bool = False

    # Initial Products
    products: List[ThemeProductCreate] = []

    @validator("slug")
    def slug_must_be_url_safe(cls, v):
        """Ensure slug is URL-safe."""
        import re

        if not re.match(r"^[a-z0-9-]+$", v):
            raise ValueError(
                "Slug must contain only lowercase letters, numbers, and hyphens"
            )
        return v


class ThemeUpdate(BaseModel):
    """Schema for updating an existing theme."""

    title: Optional[str] = Field(None, min_length=1, max_length=200)
    description: Optional[str] = Field(None, min_length=1)
    meta_description: Optional[str] = Field(None, max_length=300)
    meta_keywords: Optional[str] = Field(None, max_length=500)
    og_image_url: Optional[str] = None
    visibility: Optional[ThemeVisibility] = None
    banner_image_url: Optional[str] = None
    is_featured: Optional[bool] = None
    campaign_start_date: Optional[datetime] = None
    campaign_end_date: Optional[datetime] = None


class ThemeProductResponse(BaseModel):
    """Schema for theme product response."""

    id: int
    product_id: int
    product_name: str
    product_sku: str
    unit_price: Decimal
    display_order: int

    class Config:
        from_attributes = True


class ThemePriceBreakdown(BaseModel):
    """Schema for theme price breakdown."""

    subtotal: Decimal
    tax_amount: Decimal
    total: Decimal
    product_count: int
    products: List[dict]


class ThemeResponse(BaseModel):
    """Schema for theme response."""

    id: int
    theme_type: ThemeType
    vendor_id: Optional[int]
    title: str
    description: str
    slug: str
    status: ThemeStatus
    visibility: ThemeVisibility
    selection_mode: ProductSelectionMode
    is_featured: bool
    version: int
    created_at: datetime
    updated_at: datetime
    published_at: Optional[datetime]
    
    # Image fields
    thumbnail_image_url: Optional[str] = None
    banner_image_url: Optional[str] = None
    og_image_url: Optional[str] = None

    # Computed fields
    price_breakdown: Optional[ThemePriceBreakdown] = None
    is_available: Optional[bool] = None

    class Config:
        from_attributes = True


class ThemeListResponse(BaseModel):
    """Schema for paginated theme list response."""

    themes: List[ThemeResponse]
    total: int
    page: int
    page_size: int

    class Config:
        from_attributes = True


# Kit Schemas


class KitItemResponse(BaseModel):
    """Schema for kit item response."""

    id: int
    product_id: int
    product_name: str
    product_sku: Optional[str]
    unit_price: Decimal
    tax_rate: Decimal
    tax_amount: Decimal
    total: Decimal
    requires_customization: bool
    customization_status: Optional[str]

    class Config:
        from_attributes = True


class KitResponse(BaseModel):
    """Schema for kit response."""

    id: int
    order_id: int
    theme_id: int
    theme_title: str
    theme_description: str
    subtotal: Decimal
    theme_discount: Decimal
    tax_amount: Decimal
    total: Decimal
    status: KitStatus
    requires_customization: bool
    customization_approved_count: int
    customization_rejected_count: int
    created_at: datetime

    # Kit items
    items: Optional[List[KitItemResponse]] = None

    class Config:
        from_attributes = True


# State Transition Schemas


class ThemeStateTransition(BaseModel):
    """Schema for theme state transition request."""

    to_status: ThemeStatus
    reason: Optional[str] = None


class ThemeAvailability(BaseModel):
    """Schema for theme availability response."""

    is_available: bool
    unavailable_products: List[dict]
    total_products: int
    available_products: int
