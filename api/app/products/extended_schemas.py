"""
Variant management schemas for product variants.
"""

from decimal import Decimal
from typing import Optional, Dict
from pydantic import BaseModel, ConfigDict, Field


class VariantUpdateRequest(BaseModel):
    """Schema for updating variant details"""

    name: Optional[str] = Field(None, min_length=1)
    price_offset: Optional[Decimal] = None
    attributes: Optional[Dict[str, str]] = None


class StockUpdateRequest(BaseModel):
    """Schema for updating stock quantity"""

    quantity: int = Field(..., ge=0)
    low_stock_threshold: Optional[int] = Field(None, ge=0)


class BulkApproveRequest(BaseModel):
    """Schema for bulk approve operation"""

    product_ids: list[int] = Field(..., min_length=1, max_length=100)


class BulkArchiveRequest(BaseModel):
    """Schema for bulk archive operation"""

    product_ids: list[int] = Field(..., min_length=1, max_length=100)


class BulkStockUpdateRequest(BaseModel):
    """Schema for bulk stock update"""

    updates: list[Dict[str, int]] = Field(..., min_length=1, max_length=100)
    # Format: [{"variant_id": 1, "quantity": 50}, ...]


class CategoryCreateRequest(BaseModel):
    # Strip so a name of only spaces fails min_length instead of saving an empty slug.
    model_config = ConfigDict(str_strip_whitespace=True)

    """Schema for creating category"""

    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = None
    display_order: int = Field(default=0, ge=0)
    is_active: bool = True


class CategoryUpdateRequest(BaseModel):
    # Strip so a name of only spaces fails min_length instead of saving an empty slug.
    model_config = ConfigDict(str_strip_whitespace=True)

    """Schema for updating category"""

    name: Optional[str] = Field(None, min_length=1, max_length=100)
    description: Optional[str] = None
    display_order: Optional[int] = Field(None, ge=0)
    is_active: Optional[bool] = None


class SubcategoryCreateRequest(BaseModel):
    # Strip so a name of only spaces fails min_length instead of saving an empty slug.
    model_config = ConfigDict(str_strip_whitespace=True)

    """Schema for creating subcategory"""

    category_id: int = Field(..., gt=0)
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = None
    display_order: int = Field(default=0, ge=0)
    is_active: bool = True


class SubcategoryUpdateRequest(BaseModel):
    # Strip so a name of only spaces fails min_length instead of saving an empty slug.
    model_config = ConfigDict(str_strip_whitespace=True)

    """Schema for updating subcategory"""

    name: Optional[str] = Field(None, min_length=1, max_length=100)
    description: Optional[str] = None
    display_order: Optional[int] = Field(None, ge=0)
    is_active: Optional[bool] = None
