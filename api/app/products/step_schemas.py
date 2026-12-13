"""
Step-Based Product Creation Schemas

Production-grade schemas for multi-step product creation workflow.
Each step has its own validation rules and example data.
"""

from decimal import Decimal
from typing import List, Optional, Dict
from pydantic import BaseModel, Field, field_validator, model_validator, ConfigDict
from enum import Enum
from app.products.enums import ProductVisibility


# ============================================================================
# STEP 1: Basic Details
# ============================================================================

class Step1ProductCreate(BaseModel):
    """
    Step 1: Basic Product Details - Initial product creation with draft status.
    
    Creates product record with essential fields and generates variants
    from selected option values.
    """
    
    product_name: str = Field(
        ...,
        min_length=3,
        max_length=200,
        description="Product name - clear, descriptive, SEO-friendly",
        examples=["Premium Cotton T-Shirt"]
    )
    
    category_id: int = Field(
        ...,
        gt=0,
        description="Parent category ID",
        examples=[2]
    )
    
    subcategory_id: int = Field(
        ...,
        gt=0,
        description="Subcategory ID - must belong to specified category",
        examples=[5]
    )
    
    brand: Optional[str] = Field(
        None,
        max_length=100,
        description="Brand name (optional)",
        examples=["Premium Basics"]
    )
    
    base_price: Decimal = Field(
        ...,
        gt=0,
        decimal_places=2,
        description="Base selling price (INR)",
        examples=[Decimal("599.00")]
    )
    
    compare_price: Optional[Decimal] = Field(
        None,
        gt=0,
        decimal_places=2,
        description="Original/strikethrough price for showing discount (INR)",
        examples=[Decimal("799.00")]
    )
    
    gst_percentage: Decimal = Field(
        default=Decimal("18.00"),
        ge=0,
        le=100,
        decimal_places=2,
        description="GST percentage applicable",
        examples=[Decimal("18.00")]
    )
    
    stock: int = Field(
        ...,
        ge=0,
        description="Initial stock quantity",
        examples=[100]
    )
    
    selected_option_value_ids: List[int] = Field(
        ...,
        min_length=1,
        description="List of option value IDs to generate variants (e.g., Size: M, Color: Blue)",
        examples=[[12, 18, 24]]
    )
    
    # Product Visibility (Multi-Tenant)
    product_visibility: str = Field(
        default="PUBLIC",
        description="Product visibility: PUBLIC (all) or VENDOR (curated vendors only)",
        examples=["PUBLIC"]
    )
    
    vendor_ids: List[int] = Field(
        default=[],
        description="List of vendor IDs (required when product_visibility=VENDOR)",
        examples=[[1, 2, 5]]
    )
    
    model_config = ConfigDict(
        json_schema_extra={
            "examples": [
                {
                    "product_name": "Premium Cotton T-Shirt",
                    "category_id": 2,
                    "subcategory_id": 5,
                    "brand": "Premium Basics",
                    "base_price": 599.00,
                    "compare_price": 799.00,
                    "gst_percentage": 18.00,
                    "stock": 100,
                    "selected_option_value_ids": [12, 18, 24],
                    "product_visibility": "PUBLIC",
                    "vendor_ids": []
                },
                {
                    "product_name": "Executive Leather Portfolio",
                    "category_id": 8,
                    "subcategory_id": 22,
                    "brand": "Premium",
                    "base_price": 1200.00,
                    "compare_price": 1800.00,
                    "gst_percentage": 18.00,
                    "stock": 50,
                    "selected_option_value_ids": [45, 46],
                    "product_visibility": "VENDOR",
                    "vendor_ids": [1, 2, 5]
                }
            ]
        }
    )
    
    @field_validator('compare_price')
    def validate_compare_price(cls, v, info):
        """Compare price must be greater than base price if provided"""
        if v is not None and 'base_price' in info.data:
            if v <= info.data['base_price']:
                raise ValueError('compare_price must be greater than base_price')
        return v
    
    @field_validator('product_name')
    def sanitize_product_name(cls, v):
        """Remove excessive whitespace and validate format"""
        v = ' '.join(v.split())  # Normalize whitespace
        if v.startswith('-') or v.endswith('-'):
            raise ValueError('Product name cannot start or end with hyphen')
        return v
    
    @field_validator('product_visibility')
    def validate_visibility_enum(cls, v):
        """Validate visibility is PUBLIC or VENDOR"""
        if v not in [ProductVisibility.PUBLIC.value, ProductVisibility.VENDOR.value]:
            raise ValueError('product_visibility must be PUBLIC or VENDOR')
        return v
    
    @model_validator(mode='after')
    def validate_visibility_configuration(self):
        """Cross-field validation: VENDOR visibility requires vendor_ids"""
        if self.product_visibility == ProductVisibility.VENDOR.value:
            if not self.vendor_ids or len(self.vendor_ids) == 0:
                raise ValueError(
                    'vendor_ids required when product_visibility is VENDOR'
                )
        elif self.product_visibility == ProductVisibility.PUBLIC.value:
            if self.vendor_ids and len(self.vendor_ids) > 0:
                raise ValueError(
                    'vendor_ids must be empty when product_visibility is PUBLIC'
                )
        return self


class Step1ProductResponse(BaseModel):
    """Response after Step 1 completion"""
    
    id: int
    product_name: str
    slug: str
    category_id: int
    subcategory_id: int
    brand: Optional[str]
    base_price: Decimal
    compare_price: Optional[Decimal]
    gst_percentage: Decimal
    stock: int
    status: str
    current_step: int
    created_by_admin_id: Optional[int]
    variants_count: int
    product_visibility: str
    curated_vendors_count: int
    created_at: str
    
    model_config = ConfigDict(from_attributes=True)


# ============================================================================
# STEP 2: Description & SEO
# ============================================================================

class Step2ProductUpdate(BaseModel):
    """
    Step 2: Description & SEO - Content and metadata update.
    
    Updates only description and SEO fields without affecting Step 1 data.
    """
    
    short_description: Optional[str] = Field(
        None,
        max_length=500,
        description="Brief product description for listings (optional)",
        examples=["Comfortable premium cotton t-shirt perfect for everyday wear"]
    )
    
    full_description: str = Field(
        ...,
        min_length=50,
        max_length=5000,
        description="Detailed product description with features and benefits",
        examples=["This premium cotton t-shirt is crafted from 100% organic cotton..."]
    )
    
    meta_title: Optional[str] = Field(
        None,
        max_length=60,
        description="SEO meta title (50-60 chars optimal)",
        examples=["Premium Cotton T-Shirt | Comfortable & Stylish"]
    )
    
    meta_description: Optional[str] = Field(
        None,
        max_length=160,
        description="SEO meta description (150-160 chars optimal)",
        examples=["Shop our premium cotton t-shirt. 100% organic cotton, comfortable fit, perfect for any occasion. Available in multiple colors and sizes."]
    )
    
    specifications: Optional[Dict[str, str]] = Field(
        default_factory=dict,
        description="Dynamic key-value specifications",
        examples=[{
            "Material": "100% Organic Cotton",
            "Fabric": "Jersey",
            "Fit": "Regular Fit",
            "Neck": "Round Neck",
            "Sleeve": "Short Sleeve",
            "Care Instructions": "Machine wash cold"
        }]
    )
    
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "short_description": "Comfortable premium cotton t-shirt perfect for everyday wear",
                "full_description": "This premium cotton t-shirt is crafted from 100% organic cotton, providing exceptional comfort and breathability. Features include reinforced stitching, pre-shrunk fabric, and colorfast dyes. Perfect for casual wear, workouts, or layering.",
                "meta_title": "Premium Cotton T-Shirt | Comfortable & Stylish",
                "meta_description": "Shop our premium cotton t-shirt. 100% organic cotton, comfortable fit, perfect for any occasion. Available in multiple colors and sizes.",
                "specifications": {
                    "Material": "100% Organic Cotton",
                    "Fabric": "Jersey",
                    "Fit": "Regular Fit",
                    "Neck": "Round Neck",
                    "Sleeve": "Short Sleeve",
                    "Care Instructions": "Machine wash cold",
                    "GSM": "180",
                    "Country of Origin": "India"
                }
            }
        }
    )
    
    @field_validator('full_description')
    def validate_description_quality(cls, v):
        """Ensure description has meaningful content"""
        # Remove HTML tags for length validation
        import re
        clean_text = re.sub(r'<[^>]+>', '', v)
        if len(clean_text.strip()) < 50:
            raise ValueError('Description must have at least 50 characters of actual content')
        return v
    
    @field_validator('meta_title')
    def validate_meta_title_length(cls, v):
        """Warn if meta title is not optimal length"""
        if v and len(v) > 60:
            # Still allow but log warning
            pass
        return v


class Step2ProductResponse(BaseModel):
    """Response after Step 2 completion"""
    
    id: int
    product_name: str
    short_description: Optional[str]
    full_description: str
    meta_title: Optional[str]
    meta_description: Optional[str]
    specifications: Dict[str, str]
    status: str
    current_step: int
    
    model_config = ConfigDict(from_attributes=True)


# ============================================================================
# STEP 3: Images & Media
# ============================================================================

class ImageUploadResponse(BaseModel):
    """Response for individual image upload"""
    
    id: int
    image_url: str
    thumbnail_url: str
    display_order: int
    is_primary: bool
    file_size: int
    width: int
    height: int
    color_option_value_id: Optional[int] = Field(None, validation_alias="color_variant_id")
    
    model_config = ConfigDict(from_attributes=True)


class ImageDeleteResponse(BaseModel):
    """
    Response for image deletion operation.
    
    Returns confirmation of deletion and information about primary image reassignment.
    """
    
    message: str = Field(
        ...,
        description="Success message",
        examples=["Image deleted successfully"]
    )
    
    deleted_image_id: int = Field(
        ...,
        description="ID of the deleted image",
        examples=[12]
    )
    
    new_primary_image_id: Optional[int] = Field(
        None,
        description="ID of the new primary image (if reassigned), None if no images remain",
        examples=[15]
    )
    
    remaining_images_count: int = Field(
        ...,
        description="Number of images remaining for the product",
        examples=[3]
    )
    
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "message": "Image deleted successfully",
                "deleted_image_id": 12,
                "new_primary_image_id": 15,
                "remaining_images_count": 3
            }
        }
    )


class Step3ImageReorderRequest(BaseModel):
    """Request to reorder images"""
    
    image_orders: List[Dict[str, int]] = Field(
        ...,
        description="List of {image_id: display_order} mappings",
        examples=[[
            {"image_id": 1, "display_order": 0},
            {"image_id": 2, "display_order": 1},
            {"image_id": 3, "display_order": 2}
        ]]
    )
    
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "image_orders": [
                    {"image_id": 1, "display_order": 0},
                    {"image_id": 2, "display_order": 1},
                    {"image_id": 3, "display_order": 2}
                ]
            }
        }
    )


class Step3SetPrimaryImageRequest(BaseModel):
    """Request to set primary image"""
    
    image_id: int = Field(
        ...,
        gt=0,
        description="Image ID to set as primary",
        examples=[1]
    )


class Step3ProductResponse(BaseModel):
    """Response after Step 3 completion"""
    
    id: int
    product_name: str
    images: List[ImageUploadResponse]
    primary_image_url: Optional[str] = None
    status: str
    current_step: int
    
    model_config = ConfigDict(from_attributes=True)


# ============================================================================
# STEP 4: Customization (Branding Areas with Coordinates)
# ============================================================================

class MockupAreaFields(BaseModel):
    """Optional data the storefront mockup uses to warp artwork onto the photo."""

    corners: Optional[List[List[float]]] = Field(
        None, description="Four corners [[x,y]...] TL, TR, BR, BL in reference-image px (perspective)"
    )
    surface: Optional[str] = Field(None, pattern="^(flat|cylinder|fabric)$")
    curvature: Optional[float] = Field(None, ge=0, le=1)
    print_method: Optional[str] = Field(None, pattern="^(print|embroidery|engrave|emboss)$")

    @field_validator("corners")
    @classmethod
    def _four_corners(cls, v):
        if v is not None and (len(v) != 4 or any(len(p) != 2 for p in v)):
            raise ValueError("corners must be four [x, y] points")
        return v


class ProductBrandingAreaCreate(MockupAreaFields):
    """
    Create a branding area with coordinate-based positioning.
    
    Defines WHERE on a product image customers can add custom branding.
    Uses pixel coordinates on a reference image for visual precision.
    """
    
    name: str = Field(
        ...,
        min_length=1,
        max_length=100,
        description="Branding area name (e.g., 'Front Print', 'Back Logo')",
        examples=["Front Print"]
    )
    
    reference_image_id: int = Field(
        ...,
        gt=0,
        description="Product image ID to use as visual reference",
        examples=[25]
    )
    
    x_coordinate: int = Field(
        ...,
        ge=0,
        description="X position in pixels on the reference image",
        examples=[120]
    )
    
    y_coordinate: int = Field(
        ...,
        ge=0,
        description="Y position in pixels on the reference image",
        examples=[80]
    )
    
    width: int = Field(
        ...,
        gt=0,
        description="Branding area width in pixels",
        examples=[300]
    )
    
    height: int = Field(
        ...,
        gt=0,
        description="Branding area height in pixels",
        examples=[200]
    )
    
    customization_price: Decimal = Field(
        ...,
        ge=0,
        description="Additional cost for customizing this area (in INR)",
        examples=[Decimal("99.00")]
    )
    
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "name": "Front Print",
                "reference_image_id": 25,
                "x_coordinate": 120,
                "y_coordinate": 80,
                "width": 300,
                "height": 200,
                "customization_price": 99.00
            }
        }
    )


class ProductBrandingAreaUpdate(MockupAreaFields):
    """Update existing branding area (includes ID)"""
    
    id: Optional[int] = Field(
        None,
        description="Existing branding area ID (if updating)"
    )
    
    name: str = Field(..., min_length=1, max_length=100)
    reference_image_id: int = Field(..., gt=0)
    x_coordinate: int = Field(..., ge=0)
    y_coordinate: int = Field(..., ge=0)
    width: int = Field(..., gt=0)
    height: int = Field(..., gt=0)
    customization_price: Decimal = Field(..., ge=0)


class Step4CustomizationRequest(BaseModel):
    """
    Request to configure product customization settings.
    
    Controls whether a product supports customization and defines branding areas.
    """
    
    is_customizable: bool = Field(
        ...,
        description="Whether this product supports customization"
    )
    
    branding_areas: List[ProductBrandingAreaCreate] = Field(
        default=[],
        description="List of branding areas (required if is_customizable=true)"
    )
    
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "is_customizable": True,
                "branding_areas": [
                    {
                        "name": "Front Print",
                        "reference_image_id": 25,
                        "x_coordinate": 120,
                        "y_coordinate": 80,
                        "width": 300,
                        "height": 200,
                        "customization_price": 99.00
                    },
                    {
                        "name": "Back Logo",
                        "reference_image_id": 26,
                        "x_coordinate": 150,
                        "y_coordinate": 100,
                        "width": 250,
                        "height": 250,
                        "customization_price": 149.00
                    }
                ]
            }
        }
    )
    
    @model_validator(mode='after')
    def validate_branding_areas(self):
        """Validate branding areas based on is_customizable flag"""
        if self.is_customizable and not self.branding_areas:
            raise ValueError(
                "At least one branding area is required when is_customizable is True"
            )
        return self


class ProductBrandingAreaResponse(MockupAreaFields):
    """Response for a single branding area (used in PATCH response)"""
    
    id: int
    name: str
    reference_image_id: int
    x_coordinate: int
    y_coordinate: int
    width: int
    height: int
    customization_price: Decimal
    created_at: str
    
    model_config = ConfigDict(from_attributes=True)


class ReferenceImageInfo(BaseModel):
    """Reference image information for branding area"""
    
    id: int
    image_url: str
    
    model_config = ConfigDict(from_attributes=True)


class ProductBrandingAreaDetailResponse(MockupAreaFields):
    """Detailed response for a single branding area with reference image"""
    
    id: int
    name: str
    reference_image: ReferenceImageInfo
    x_coordinate: int
    y_coordinate: int
    width: int
    height: int
    customization_price: Decimal
    
    model_config = ConfigDict(
        from_attributes=True,
        json_schema_extra={
            "example": {
                "id": 1,
                "name": "Front Print",
                "reference_image": {
                    "id": 25,
                    "image_url": "https://cdn.cloudinary.com/products/25.jpg"
                },
                "x_coordinate": 120,
                "y_coordinate": 80,
                "width": 300,
                "height": 200,
                "customization_price": 99.00
            }
        }
    )


class Step4CustomizationGetResponse(BaseModel):
    """Response for GET customization settings (includes reference images)"""
    
    product_id: int
    product_name: str
    is_customizable: bool
    branding_areas: List[ProductBrandingAreaDetailResponse]
    
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "product_id": 12,
                "product_name": "Premium Cotton T-Shirt",
                "is_customizable": True,
                "branding_areas": [
                    {
                        "id": 1,
                        "name": "Front Print",
                        "reference_image": {
                            "id": 25,
                            "image_url": "https://cdn.cloudinary.com/products/25.jpg"
                        },
                        "x_coordinate": 120,
                        "y_coordinate": 80,
                        "width": 300,
                        "height": 200,
                        "customization_price": 99.00
                    },
                    {
                        "id": 2,
                        "name": "Back Logo",
                        "reference_image": {
                            "id": 26,
                            "image_url": "https://cdn.cloudinary.com/products/26.jpg"
                        },
                        "x_coordinate": 150,
                        "y_coordinate": 100,
                        "width": 250,
                        "height": 250,
                        "customization_price": 149.00
                    }
                ]
            }
        }
    )


class Step4CustomizationResponse(BaseModel):
    """Response after configuring customization settings"""
    
    id: int
    product_name: str
    is_customizable: bool
    branding_areas: List[ProductBrandingAreaResponse]
    status: str
    current_step: int
    message: str
    
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "id": 23,
                "product_name": "Premium Cotton T-Shirt",
                "is_customizable": True,
                "branding_areas": [
                    {
                        "id": 1,
                        "name": "Front Print",
                        "reference_image_id": 25,
                        "x_coordinate": 120,
                        "y_coordinate": 80,
                        "width": 300,
                        "height": 200,
                        "customization_price": 99.00,
                        "created_at": "2026-02-24T10:30:00"
                    }
                ],
                "status": "DRAFT",
                "current_step": 4,
                "message": "Customization settings saved successfully"
            }
        }
    )


# ============================================================================
# STEP 4: Branding Areas (Legacy - Original System)
# ============================================================================

class Step4BrandingAreaCreate(BaseModel):
    """Single branding area definition"""
    
    area_name: str = Field(
        ...,
        min_length=1,
        max_length=100,
        description="Branding position name",
        examples=["Front Center", "Back Upper", "Left Sleeve"]
    )
    
    max_width: Optional[Decimal] = Field(
        None,
        gt=0,
        description="Maximum branding width in inches",
        examples=[Decimal("8.0")]
    )
    
    max_height: Optional[Decimal] = Field(
        None,
        gt=0,
        description="Maximum branding height in inches",
        examples=[Decimal("10.0")]
    )
    
    notes: Optional[str] = Field(
        None,
        max_length=500,
        description="Additional notes for this branding area",
        examples=["Ideal for logo placement"]
    )


class Step4BrandingAreasRequest(BaseModel):
    """Request to save multiple branding areas"""
    
    branding_areas: List[Step4BrandingAreaCreate] = Field(
        ...,
        min_length=1,
        max_length=10,
        description="List of branding areas (1-10 areas)",
        examples=[[
            {
                "area_name": "Front Center",
                "max_width": 8.0,
                "max_height": 10.0,
                "notes": "Ideal for logo placement"
            },
            {
                "area_name": "Back Upper",
                "max_width": 12.0,
                "max_height": 12.0,
                "notes": "Large branding area"
            }
        ]]
    )
    
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "branding_areas": [
                    {
                        "area_name": "Front Center",
                        "max_width": 8.0,
                        "max_height": 10.0,
                        "notes": "Ideal for logo placement"
                    },
                    {
                        "area_name": "Back Upper",
                        "max_width": 12.0,
                        "max_height": 12.0,
                        "notes": "Large branding area"
                    },
                    {
                        "area_name": "Left Sleeve",
                        "max_width": 3.0,
                        "max_height": 3.0,
                        "notes": "Small logo area"
                    }
                ]
            }
        }
    )


class BrandingAreaResponse(BaseModel):
    """Response for single branding area"""
    
    id: int
    area_name: str
    max_width: Optional[Decimal]
    max_height: Optional[Decimal]
    notes: Optional[str]
    
    model_config = ConfigDict(from_attributes=True)


class Step4ProductResponse(BaseModel):
    """Response after Step 4 completion"""
    
    id: int
    product_name: str
    branding_areas: List[BrandingAreaResponse]
    status: str
    current_step: int
    
    model_config = ConfigDict(from_attributes=True)


# ============================================================================
# PUBLISH
# ============================================================================

class ProductPublishRequest(BaseModel):
    """
    Request to publish product from DRAFT to ACTIVE.
    
    No additional data required - validation happens server-side.
    """
    
    model_config = ConfigDict(
        json_schema_extra={
            "example": {}
        }
    )


class ProductPublishResponse(BaseModel):
    """Response after successful publish"""
    
    id: int
    product_name: str
    slug: str
    status: str
    published_at: str
    message: str
    
    model_config = ConfigDict(from_attributes=True)


# ============================================================================
# COMPLETE PRODUCT RESPONSE (All Steps)
# ============================================================================

class VariantSummary(BaseModel):
    """Variant summary for product response"""
    
    id: int
    sku: str
    combination_name: str
    price: Decimal
    stock: int
    is_available: bool
    
    model_config = ConfigDict(from_attributes=True)


class CompleteProductResponse(BaseModel):
    """
    Complete product details including all steps.
    Used for GET requests to view full product state.
    """
    
    id: int
    created_by_admin_id: Optional[int]
    product_name: str
    slug: str
    
    # Step 1 fields
    category_id: int
    subcategory_id: int
    brand: Optional[str]
    base_price: Decimal
    compare_price: Optional[Decimal]
    gst_percentage: Decimal
    stock: int
    product_visibility: str
    vendor_ids: List[int] = []
    
    # Step 2 fields
    short_description: Optional[str]
    full_description: Optional[str]
    meta_title: Optional[str]
    meta_description: Optional[str]
    specifications: Dict[str, str]
    
    # Step 3 fields
    images: List[ImageUploadResponse]
    primary_image_url: Optional[str]
    
    # Step 4 fields
    branding_areas: List[BrandingAreaResponse]
    
    # Variants
    variants: List[VariantSummary]
    
    # Metadata
    status: str
    current_step: int
    created_at: str
    updated_at: str
    
    model_config = ConfigDict(from_attributes=True)


# ============================================================================
# VALIDATION ERROR RESPONSES
# ============================================================================

class ValidationError(BaseModel):
    """Single validation error"""
    
    field: str
    message: str
    code: str


class PublishValidationResponse(BaseModel):
    """Response for product publish validation"""
    
    is_valid: bool = Field(..., description="Whether product passes all validation checks")
    errors: List[ValidationError] = Field(default_factory=list, description="List of validation errors")
    warnings: List[str] = Field(default_factory=list, description="List of validation warnings")
    
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "is_valid": False,
                "errors": [
                    {
                        "field": "images",
                        "message": "At least one product image is required",
                        "code": "MISSING_IMAGES"
                    },
                    {
                        "field": "description",
                        "message": "Description must be at least 50 characters",
                        "code": "MISSING_DESCRIPTION"
                    }
                ],
                "warnings": [
                    "Meta title is missing or too short - important for SEO"
                ]
            }
        }
    )


# ==================== Step-4 Customization Validation Schemas ====================


class ValidationErrorSchema(BaseModel):
    """Single validation error"""
    field: str
    code: str
    message: str
    
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "field": "branding_areas[0].customization_price",
                "code": "INVALID_PRICE",
                "message": "Branding area 'Front Print' has invalid price 0.00, must be > 0"
            }
        }
    )


class Step4ValidationResponse(BaseModel):
    """Response for Step-4 customization validation"""
    is_valid: bool
    errors: List[ValidationErrorSchema]
    product_id: int
    customization_enabled: bool
    areas_count: int
    
    model_config = ConfigDict(
        json_schema_extra={
            "examples": [
                {
                    "is_valid": True,
                    "errors": [],
                    "product_id": 42,
                    "customization_enabled": True,
                    "areas_count": 2
                },
                {
                    "is_valid": False,
                    "errors": [
                        {
                            "field": "branding_areas[0].customization_price",
                            "code": "INVALID_PRICE",
                            "message": "Branding area 'Front Print' has invalid price 0.00, must be > 0"
                        },
                        {
                            "field": "branding_areas[1].reference_image_id",
                            "code": "REFERENCE_IMAGE_NOT_FOUND",
                            "message": "Branding area 'Back Logo' references non-existent image ID 999"
                        }
                    ],
                    "product_id": 42,
                    "customization_enabled": True,
                    "areas_count": 2
                }
            ]
        }
    )


class DeleteCustomizationResponse(BaseModel):
    """Response for deleting entire customization"""
    success: bool
    deleted_areas_count: int
    product_id: int
    has_customization: bool
    message: str
    
    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "success": True,
                "deleted_areas_count": 3,
                "product_id": 42,
                "has_customization": False,
                "message": "Deleted 3 branding area(s) and disabled customization"
            }
        }
    )


class DeleteBrandAreaResponse(BaseModel):
    """Response for deleting a specific branding area"""
    success: bool
    deleted_area_id: int
    deleted_area_name: str
    product_id: int
    remaining_areas_count: int
    auto_disabled_customization: bool
    message: str
    
    model_config = ConfigDict(
        json_schema_extra={
            "examples": [
                {
                    "success": True,
                    "deleted_area_id": 5,
                    "deleted_area_name": "Left Sleeve",
                    "product_id": 42,
                    "remaining_areas_count": 2,
                    "auto_disabled_customization": False,
                    "message": "Deleted branding area 'Left Sleeve'. 2 area(s) remaining."
                },
                {
                    "success": True,
                    "deleted_area_id": 8,
                    "deleted_area_name": "Front Print",
                    "product_id": 42,
                    "remaining_areas_count": 0,
                    "auto_disabled_customization": True,
                    "message": "Deleted branding area 'Front Print'. 0 area(s) remaining."
                }
            ]
        }
    )
