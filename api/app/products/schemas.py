from decimal import Decimal
from typing import List, Optional, Any, Dict
from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict, EmailStr, AliasChoices
from app.products.enums import ProductStatus, VisibilityType
from app.customizations.schemas import BrandingAreaResponse
from app.products.step_schemas import ProductBrandingAreaDetailResponse


# --- Review Schemas ---
class ReviewBase(BaseModel):
    rating: int = Field(..., ge=1, le=5)
    comment: Optional[str] = None


class ReviewCreate(ReviewBase):
    product_id: int


class ReviewRead(ReviewBase):
    id: int
    user_id: int
    is_published: bool
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)


# --- Stock Schemas ---
class StockBase(BaseModel):
    quantity: int = 0
    low_stock_threshold: int = 10
    is_managed: bool = True


class StockCreate(BaseModel):
    quantity: int = Field(..., ge=0)


class StockRead(StockBase):
    model_config = ConfigDict(from_attributes=True)


# --- Specification Schemas ---
class SpecificationCreate(BaseModel):
    name: str = Field(..., min_length=1)
    value: str = Field(..., min_length=1)


# --- Variant Schemas ---
class VariantBase(BaseModel):
    sku: str
    name: str
    price_offset: Decimal = Decimal("0.00")
    attributes: dict = {}


class VariantRead(VariantBase):
    id: int
    stock: int = 0
    stock_record: Optional[StockRead] = None
    model_config = ConfigDict(from_attributes=True)


class VariantCreate(BaseModel):
    name: str = Field(..., min_length=1)
    attributes: Dict[str, str] = Field(default_factory=dict)
    stock: Optional[StockCreate] = None


# --- Product Schemas ---
class ProductBase(BaseModel):
    name: str
    sku: str
    slug: str
    description: Optional[str] = None
    thumbnail_url: Optional[str] = None
    is_customizable: bool = False
    base_price: Decimal
    offer_price: Optional[Decimal] = None
    tax_rate: Decimal = Decimal("18.00")
    visibility: VisibilityType = VisibilityType.PUBLIC
    average_rating: Decimal = Decimal("0.00")
    review_count: int = 0
    meta_title: Optional[str] = None
    meta_description: Optional[str] = None


class ProductCreate(ProductBase):
    subcategory_id: int
    variants: List[VariantCreate] = []


# --- Enhanced Product Creation Schema ---
class ProductCreateRequest(BaseModel):
    """Enhanced schema for admin-based product creation with wizard support"""

    subcategory_id: int = Field(
        ..., gt=0, description="Subcategory this product belongs to"
    )
    name: str = Field(..., min_length=1, max_length=200, description="Product name")
    description: Optional[str] = Field(None, description="Product description")
    base_price: Decimal = Field(..., gt=0, description="Base selling price")
    offer_price: Optional[Decimal] = Field(
        None, gt=0, description="Active flash sale price"
    )
    tax_rate: Decimal = Field(
        default=Decimal("18.00"), ge=0, le=100, description="GST percentage"
    )
    status: ProductStatus = Field(
        default=ProductStatus.DRAFT, description="Product status"
    )
    vendor_id: Optional[int] = Field(
        None, description="Owner vendor ID (legacy support)"
    )
    is_customizable: bool = Field(
        default=False, description="Whether product supports customization"
    )
    wizard_completeness: Dict[str, bool] = Field(
        default_factory=lambda: {
            "step_1": False,
            "step_2": False,
            "step_3": False,
            "step_4": False,
        },
        description="Wizard step completion tracking",
    )
    variants: List[VariantCreate] = Field(
        default_factory=list, description="Product variants"
    )
    specifications: Optional[List[SpecificationCreate]] = Field(
        None, description="Technical specifications"
    )
    branding_areas: Optional[List[str]] = Field(
        None, description="Available branding areas"
    )

    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "subcategory_id": 5,
                "name": "Premium Cotton T-Shirt",
                "description": "High-quality cotton t-shirt perfect for corporate gifting",
                "base_price": 599.00,
                "tax_rate": 18.00,
                "status": "DRAFT",
                "is_customizable": True,
            }
        }
    )


class ProductUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    thumbnail_url: Optional[str] = None
    base_price: Optional[Decimal] = None
    offer_price: Optional[Decimal] = None
    status: Optional[ProductStatus] = None
    visibility: Optional[VisibilityType] = None
    meta_title: Optional[str] = None
    meta_description: Optional[str] = None
    wizard_completeness: Optional[Dict[str, bool]] = None


# --- Category Schemas ---
class CategoryBase(BaseModel):
    name: str
    slug: str
    description: Optional[str] = None
    image_url: Optional[str] = None
    display_order: int = 0
    is_active: bool = True

    model_config = ConfigDict(from_attributes=True)


class SubcategoryBase(BaseModel):
    name: str
    slug: str
    description: Optional[str] = None
    display_order: int = 0
    is_active: bool = True

    model_config = ConfigDict(from_attributes=True)


class CategoryRead(CategoryBase):
    id: int
    subcategories: List["SubcategoryRead"] = []
    model_config = ConfigDict(from_attributes=True)


class SubcategoryRead(SubcategoryBase):
    id: int
    category_id: int
    category: Optional[CategoryBase] = None
    model_config = ConfigDict(from_attributes=True)


class AvailableOption(BaseModel):
    """Available option values in product variants"""

    option_name: str
    values: List[str]


# --- Product Image Schema ---
class ProductImageRead(BaseModel):
    id: int
    image_url: str
    thumbnail_url: Optional[str] = None
    display_order: int = 0
    is_primary: bool = Field(False, validation_alias="is_primary_for_variant")
    file_size: Optional[int] = None
    width: Optional[int] = None
    height: Optional[int] = None
    color_option_value_id: Optional[int] = Field(None, validation_alias="color_variant_id")

    model_config = ConfigDict(from_attributes=True)


class MockupArea(BaseModel):
    """Branding area as the storefront mockup renderer consumes it."""

    id: int
    name: str
    reference_image_id: int
    reference_image_url: Optional[str] = None
    reference_image_width: Optional[int] = None
    reference_image_height: Optional[int] = None
    x: int
    y: int
    width: int
    height: int
    corners: Optional[List[List[float]]] = None
    surface: Optional[str] = None
    curvature: Optional[float] = None
    print_method: Optional[str] = None
    customization_price: Decimal = Decimal("0")


class ColorSwatch(BaseModel):
    name: str
    hex: Optional[str] = None
    image_ids: List[int] = []


class ProductRead(ProductBase):
    id: int
    created_by_admin_id: Optional[int] = Field(
        None, description="Admin who created this product"
    )
    subcategory_id: int
    status: ProductStatus
    subcategory: Optional[SubcategoryRead] = None
    variants: List[VariantRead] = []
    available_options: List[AvailableOption] = Field(
        default_factory=list,
        description="Options available across all product variants",
    )
    reviews: List["ReviewRead"] = []
    product_visibility: Optional[str] = None
    vendor_ids: List[int] = []
    brand_stores: List[str] = []
    images: List[ProductImageRead] = Field(
        default_factory=list,
        description="Product images list"
    )
    stock: int = Field(0, description="Total stock across all variants")
    mockup_areas: List[MockupArea] = Field(
        default_factory=list,
        description="Branding areas with reference photo and surface data for the live mockup",
    )
    color_swatches: List[ColorSwatch] = Field(
        default_factory=list,
        description="Variant colours with exact hex and the photos tagged to each",
    )
    model_config = ConfigDict(from_attributes=True)


# --- Lead Capture Schemas ---
class LeadCapture(BaseModel):
    full_name: str
    email: EmailStr
    company_name: Optional[str] = None
    phone_number: Optional[str] = None
    catalog_version: Optional[str] = None
    source_url: Optional[str] = None


# --- Lead Schemas ---
class CatalogLeadCreate(BaseModel):
    full_name: str = Field(..., min_length=1, max_length=200)
    email: EmailStr
    company_name: Optional[str] = Field(None, max_length=200)
    phone_number: Optional[str] = Field(None, max_length=20)
    theme_id: Optional[int] = None
    category_id: Optional[int] = None
