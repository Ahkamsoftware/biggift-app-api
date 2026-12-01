"""
Product Options Schemas

Pydantic models for request/response validation of dynamic product options system.
"""

from typing import List, Optional
from pydantic import BaseModel, Field, ConfigDict


# ============================================================================
# ProductOption Schemas
# ============================================================================

class ProductOptionValueBase(BaseModel):
    """Base schema for option values"""
    value: str = Field(..., min_length=1, max_length=100)
    display_order: int = Field(default=0, ge=0)


class ProductOptionValueCreate(ProductOptionValueBase):
    """Schema for creating a new option value"""
    pass


class ProductOptionValueRead(ProductOptionValueBase):
    """Schema for reading option values"""
    id: int
    option_id: int
    
    model_config = ConfigDict(from_attributes=True)


class ProductOptionBase(BaseModel):
    """Base schema for product options"""
    name: str = Field(..., min_length=1, max_length=100, description="Option name (e.g., Size, Color)")
    display_order: int = Field(default=0, ge=0)


class ProductOptionCreate(ProductOptionBase):
    """Schema for creating a new product option"""
    pass


class ProductOptionRead(ProductOptionBase):
    """Schema for reading product options with their values"""
    id: int
    values: List[ProductOptionValueRead] = []
    
    model_config = ConfigDict(from_attributes=True)


class ProductOptionUpdate(BaseModel):
    """Schema for updating product option"""
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    display_order: Optional[int] = Field(None, ge=0)


# ============================================================================
# SubcategoryOption Schemas
# ============================================================================

class SubcategoryOptionCreate(BaseModel):
    """Schema for attaching an option to a subcategory"""
    option_id: int = Field(..., gt=0, description="ID of the ProductOption to attach")
    is_required: bool = Field(default=True, description="Whether this option is required for products")
    display_order: int = Field(default=0, ge=0)


class SubcategoryOptionRead(BaseModel):
    """Schema for reading subcategory options"""
    id: int
    subcategory_id: int
    option_id: int
    is_required: bool
    display_order: int
    option: ProductOptionRead
    
    model_config = ConfigDict(from_attributes=True)


class SubcategoryOptionUpdate(BaseModel):
    """Schema for updating subcategory option configuration"""
    is_required: Optional[bool] = None
    display_order: Optional[int] = Field(None, ge=0)


# ============================================================================
# Public API Schemas (for frontend/vendor)
# ============================================================================

class OptionValueSimple(BaseModel):
    """Simplified option value for public API"""
    id: int
    value: str


class OptionWithValues(BaseModel):
    """Option with its values for public consumption"""
    option_id: int
    name: str
    is_required: bool
    values: List[OptionValueSimple]


class SubcategoryOptionsResponse(BaseModel):
    """Response schema for GET /subcategories/{id}/options"""
    subcategory_id: int
    subcategory_name: str
    options: List[OptionWithValues]


# ============================================================================
# Product Enhancement Schemas
# ============================================================================

class AvailableOptionValue(BaseModel):
    """Available option value in product variants"""
    option_name: str
    values: List[str]


class ProductOptionsDetail(BaseModel):
    """Product options detail for ProductRead enhancement"""
    available_options: List[AvailableOptionValue] = Field(
        default_factory=list,
        description="Options available across all variants"
    )


# ============================================================================
# Validation Schemas
# ============================================================================

class VariantAttributeValidation(BaseModel):
    """Schema for validating variant attributes against subcategory options"""
    subcategory_id: int
    attributes: dict[str, str] = Field(
        ...,
        description="Variant attributes (e.g., {'Size': 'M', 'Color': 'Blue'})"
    )


# ============================================================================
# Bulk Operation Schemas
# ============================================================================

class BulkAddOptionValuesRequest(BaseModel):
    """Schema for bulk adding multiple values to an option"""
    values: List[str] = Field(..., min_length=1, max_length=50)


class BulkAttachOptionsRequest(BaseModel):
    """Schema for bulk attaching multiple options to a subcategory"""
    options: List[SubcategoryOptionCreate] = Field(..., min_length=1)
