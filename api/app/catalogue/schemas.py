from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field, ConfigDict

from app.catalogue.enums import CatalogueStatus


class CatalogueCategoryBase(BaseModel):
    name: str = Field(..., max_length=100)
    slug: str = Field(..., max_length=100)
    description: Optional[str] = None

class CatalogueCategoryCreate(CatalogueCategoryBase):
    pass

class CatalogueCategoryRead(CatalogueCategoryBase):
    id: int
    created_at: datetime
    updated_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


# Base schema with shared fields
class CatalogueBase(BaseModel):
    title: str = Field(..., max_length=200)
    slug: str = Field(..., max_length=200)
    description: Optional[str] = None
    product_count: int = Field(0, ge=0)
    price_range: Optional[str] = Field(None, max_length=100)
    pages: int = Field(0, ge=0)
    status: CatalogueStatus = CatalogueStatus.DRAFT
    is_featured: bool = False
    meta_description: Optional[str] = Field(None, max_length=500)
    published_at: Optional[datetime] = None
    category_id: int


# Schema for creation
class CatalogueCreate(CatalogueBase):
    theme_ids: List[int] = []


# Schema for update (Partial)
class CatalogueUpdate(BaseModel):
    title: Optional[str] = Field(None, max_length=200)
    slug: Optional[str] = Field(None, max_length=200)
    description: Optional[str] = None
    product_count: Optional[int] = Field(None, ge=0)
    price_range: Optional[str] = Field(None, max_length=100)
    pages: Optional[int] = Field(None, ge=0)
    status: Optional[CatalogueStatus] = None
    is_featured: Optional[bool] = None
    meta_description: Optional[str] = Field(None, max_length=500)
    published_at: Optional[datetime] = None
    category_id: Optional[int] = None
    theme_ids: Optional[List[int]] = None


# Minimal schemas for relationship responses to avoid circular imports
class CategoryMinimal(BaseModel):
    id: int
    name: str
    slug: str
    model_config = ConfigDict(from_attributes=True)


class ThemeMinimal(BaseModel):
    id: int
    title: str
    slug: str
    thumbnail_image_url: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)


# Response schema
class CatalogueRead(CatalogueBase):
    id: int
    file_url: Optional[str] = None
    thumbnail_url: Optional[str] = None
    published_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    
    # Relationship data
    category: CategoryMinimal
    themes: List[ThemeMinimal]

    model_config = ConfigDict(from_attributes=True)


class BulkDeleteRequest(BaseModel):
    ids: List[int] = Field(..., min_length=1)

class BulkStatusUpdateRequest(BaseModel):
    ids: List[int] = Field(..., min_length=1)
    status: CatalogueStatus
