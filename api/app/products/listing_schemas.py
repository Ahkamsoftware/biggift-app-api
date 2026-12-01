from decimal import Decimal
from typing import List, Optional, Dict
from pydantic import BaseModel, Field, ConfigDict

class PriceRangeFilter(BaseModel):
    min: Optional[Decimal] = None
    max: Optional[Decimal] = None

class FiltersApplied(BaseModel):
    search: Optional[str] = None
    category_ids: List[int] = Field(default_factory=list)
    subcategory_ids: List[int] = Field(default_factory=list)
    price_range: PriceRangeFilter = Field(default_factory=PriceRangeFilter)
    in_stock: bool = False

class CategoryMini(BaseModel):
    id: int
    name: str
    model_config = ConfigDict(from_attributes=True)

class SubcategoryMini(BaseModel):
    id: int
    name: str
    model_config = ConfigDict(from_attributes=True)

class PricingMini(BaseModel):
    base_price: Decimal
    offer_price: Optional[Decimal] = None

class ProductMedia(BaseModel):
    thumbnail: Optional[str] = None
    images: List[str] = Field(default_factory=list)

class ProductAttributes(BaseModel):
    in_stock: bool

class ProductActions(BaseModel):
    can_add_to_cart: bool = True
    can_customize: bool = False

class ProductItemRead(BaseModel):
    id: int
    name: str
    slug: str
    pricing: PricingMini
    media: ProductMedia
    category: CategoryMini
    subcategory: SubcategoryMini
    attributes: ProductAttributes
    actions: ProductActions
    model_config = ConfigDict(from_attributes=True)

class ProductListingResponse(BaseModel):
    page: int
    size: int
    total: int
    total_pages: int
    filters_applied: FiltersApplied
    items: List[ProductItemRead]
