"""
Theme Step-Based Creation Schemas

Pydantic schemas for 3-step theme creation workflow.
Each step has specific validation rules aligned with the publish requirements.
"""

from decimal import Decimal
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field, field_validator, ConfigDict
from datetime import datetime
from app.themes.enums import ThemeStatus, ThemeType, ThemeVisibility


# ============================================================================
# STEP 1: BASIC DETAILS
# ============================================================================


class Step1ThemeCreate(BaseModel):
    """
    Step 1: Basic Theme Details
    
    Creates theme draft with essential metadata.
    Auto-generates slug from theme_name.
    """
    
    theme_name: str = Field(
        ...,
        min_length=3,
        max_length=200,
        description="Theme display name - clear and SEO-friendly",
        examples=["Summer Essentials"]
    )
    
    theme_description: str = Field(
        ...,
        min_length=10,
        max_length=2000,
        description="Detailed theme description for customers",
        examples=["Hand-picked summer products for comfort and style"]
    )
    
    theme_type: ThemeType = Field(
        default=ThemeType.PLATFORM,
        description="Theme ownership type: PLATFORM, VENDOR, or CAMPAIGN",
        examples=["PLATFORM"]
    )
    
    # SEO Fields (Optional but recommended)
    meta_description: Optional[str] = Field(
        None,
        max_length=300,
        description="SEO meta description for search engines",
        examples=["Explore our best summer collection with lightweight fabrics"]
    )
    
    meta_keywords: Optional[str] = Field(
        None,
        max_length=500,
        description="SEO keywords, comma-separated",
        examples=["summer, gifts, beach, outdoor, seasonal"]
    )
    
    og_title: Optional[str] = Field(
        None,
        max_length=200,
        description="OpenGraph title for social sharing"
    )
    
    og_description: Optional[str] = Field(
        None,
        max_length=300,
        description="OpenGraph description for social sharing"
    )
    
    # Features
    key_features: List[str] = Field(
        default_factory=list,
        description="List of theme highlights/features",
        examples=[["Lightweight fabrics", "Breathable material", "Seasonal offers"]]
    )
    
    # Display Options
    is_featured: bool = Field(
        default=False,
        description="Show on homepage featured section"
    )
    
    # Campaign Fields (Required if theme_type = CAMPAIGN)
    campaign_start_date: Optional[datetime] = Field(
        None,
        description="Campaign start date (required for CAMPAIGN themes)"
    )
    
    campaign_end_date: Optional[datetime] = Field(
        None,
        description="Campaign end date (required for CAMPAIGN themes)"
    )
    
    # Vendor Assignment (Auto-set for VENDOR_ADMIN users)
    vendor_id: Optional[int] = Field(
        None,
        description="Vendor ID (auto-assigned for VENDOR themes)"
    )
    
    model_config = ConfigDict(
        json_schema_extra={
            "examples": [
                {
                    "theme_name": "Summer Essentials",
                    "theme_description": "Hand-picked summer products for comfort and style. Perfect for beach days and outdoor adventures.",
                    "theme_type": "PLATFORM",
                    "meta_description": "Explore our best summer collection with lightweight fabrics",
                    "meta_keywords": "summer, gifts, beach, outdoor, seasonal",
                    "key_features": [
                        "Lightweight fabrics",
                        "Breathable material",
                        "Seasonal offers"
                    ],
                    "is_featured": True
                }
            ]
        }
    )
    
    @field_validator('theme_name')
    def sanitize_theme_name(cls, v):
        """Sanitize theme name for XSS prevention."""
        if not v or not v.strip():
            raise ValueError('Theme name cannot be empty')
        return v.strip()
    
    @field_validator('campaign_end_date')
    def validate_campaign_dates(cls, v, info):
        """Ensure campaign end date is after start date."""
        if v is not None and 'campaign_start_date' in info.data:
            start_date = info.data['campaign_start_date']
            if start_date and v <= start_date:
                raise ValueError('campaign_end_date must be after campaign_start_date')
        return v


class Step1ThemeResponse(BaseModel):
    """Response after completing Step 1."""
    
    theme_id: int
    title: str
    slug: str
    theme_type: str
    vendor_id: Optional[int]
    status: str
    current_step: int
    wizard_completeness: Dict[str, bool]
    created_by_user_id: int
    created_at: str
    
    model_config = ConfigDict(from_attributes=True)


# ============================================================================
# STEP 2: MEDIA UPLOAD
# ============================================================================


class Step2ThemeUpdate(BaseModel):
    """
    Step 2: Theme Media Upload
    
    Accepts image URLs (upload handled separately via file upload endpoint).
    Thumbnail is required for publishing.
    """
    
    thumbnail_image_url: Optional[str] = Field(
        None,
        max_length=500,
        description="Thumbnail image URL (required for publish)",
        examples=["uploads/themes/summer-thumbnail.jpg"]
    )
    
    banner_image_url: Optional[str] = Field(
        None,
        max_length=500,
        description="Banner/hero image URL (optional)",
        examples=["uploads/themes/summer-banner.jpg"]
    )
    
    og_image_url: Optional[str] = Field(
        None,
        max_length=500,
        description="OpenGraph image for social sharing",
        examples=["uploads/themes/summer-og.jpg"]
    )
    
    model_config = ConfigDict(
        json_schema_extra={
            "examples": [
                {
                    "thumbnail_image_url": "uploads/themes/summer-thumbnail.jpg",
                    "banner_image_url": "uploads/themes/summer-banner.jpg",
                    "og_image_url": "uploads/themes/summer-og.jpg"
                }
            ]
        }
    )


class Step2ThemeResponse(BaseModel):
    """Response after completing Step 2."""
    
    theme_id: int
    title: str
    thumbnail_image_url: Optional[str]
    banner_image_url: Optional[str]
    og_image_url: Optional[str]
    status: str
    current_step: int
    wizard_completeness: Dict[str, bool]
    
    model_config = ConfigDict(from_attributes=True)


# ============================================================================
# STEP 3: PRODUCT MAPPING
# ============================================================================


class Step3ProductMapping(BaseModel):
    """
    Step 3: Map Products to Theme
    
    Associates PUBLISHED products with theme.
    Minimum 1 product required for publishing.
    """
    
    product_ids: List[int] = Field(
        ...,
        min_length=0,
        description="List of product IDs to map (can be empty for draft, min 1 for publish)",
        examples=[[23, 45, 51]]
    )
    
    @field_validator('product_ids')
    def validate_unique_product_ids(cls, v):
        """Ensure no duplicate product IDs."""
        if len(v) != len(set(v)):
            raise ValueError('Duplicate product IDs found')
        return v


class MappedProductInfo(BaseModel):
    """Information about a product mapped to theme."""
    
    product_id: int
    product_name: str
    sku: str
    base_price: Decimal
    status: str
    display_order: int
    
    model_config = ConfigDict(from_attributes=True)


class Step3ThemeResponse(BaseModel):
    """Response after completing Step 3."""
    
    theme_id: int
    title: str
    mapped_products_count: int
    products: List[MappedProductInfo]
    status: str
    current_step: int
    wizard_completeness: Dict[str, bool]
    warnings: List[str] = []
    
    model_config = ConfigDict(from_attributes=True)


# ============================================================================
# VALIDATION & PUBLISH
# ============================================================================


class ValidationError(BaseModel):
    """Structured validation error."""
    
    field: str
    message: str
    code: str


class PublishValidationResponse(BaseModel):
    """Response from theme validation check."""
    
    is_valid: bool
    theme_id: int
    current_status: str
    errors: List[ValidationError]
    warnings: List[str]
    can_publish: bool
    validation_summary: Dict[str, Any]
    
    model_config = ConfigDict(from_attributes=True)


class ThemePublishRequest(BaseModel):
    """Request to publish a theme."""
    
    reason: Optional[str] = Field(
        None,
        max_length=500,
        description="Reason for publishing (audit trail)",
        examples=["Ready for summer campaign launch"]
    )


class ThemePublishResponse(BaseModel):
    """Response after successful publish."""
    
    theme_id: int
    title: str
    status: str
    published_at: str
    published_by_user_id: int
    validation_passed: bool
    message: str
    
    model_config = ConfigDict(from_attributes=True)


# ============================================================================
# STEP PROGRESS TRACKING
# ============================================================================


class ThemeStepProgress(BaseModel):
    """Current progress of theme creation workflow."""
    
    theme_id: int
    title: str
    status: str
    current_step: int
    wizard_completeness: Dict[str, bool]
    validation_errors: List[ValidationError] = []
    can_publish: bool
    next_action: str  # "complete_step_2", "map_products", "publish"
    
    model_config = ConfigDict(from_attributes=True)


# ============================================================================
# ADMIN THEME LIST (Enhanced)
# ============================================================================


class AdminThemeListItem(BaseModel):
    """Theme summary for admin listing page."""
    
    id: int
    title: str
    slug: str
    theme_type: str
    vendor_id: Optional[int]
    status: str
    is_featured: bool
    thumbnail_image_url: Optional[str]
    products_count: int
    wizard_completeness: Dict[str, bool]
    created_at: str
    published_at: Optional[str]
    
    model_config = ConfigDict(from_attributes=True)


class AdminThemeListResponse(BaseModel):
    """Paginated admin theme list."""
    
    themes: List[AdminThemeListItem]
    total: int
    page: int
    page_size: int
    
    model_config = ConfigDict(from_attributes=True)
