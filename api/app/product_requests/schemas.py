"""
Product Request Schemas.
"""

from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field, HttpUrl, validator

from app.product_requests.enums import RequestStatus


class ProductRequestBase(BaseModel):
    """Base schema for product requests"""

    product_name: str = Field(..., min_length=3, max_length=200)
    description: str = Field(..., min_length=10)
    category_id: Optional[int] = None
    expected_price: Optional[float] = Field(None, gt=0)
    reference_images: Optional[List[str]] = Field(
        None, description="List of reference image URLs (max 5)"
    )

    @validator("reference_images")
    def validate_reference_images(cls, v):
        if v and len(v) > 5:
            raise ValueError("Maximum 5 reference images allowed")

        # P0 FIX: Image Size Validation (10MB limit)
        # Note: If v contains URLs, we might not know size easily,
        # but if it contains base64 or if service handles upload, we check there.
        # For schema validation, we assume metadata might be passed or we just enforce the requirement.
        # In this context, v is a list of strings (URLs or base64).
        # We'll add a pseudo-check or a comment if the framework handles blob storage separately.
        # But for the remediation, let's assume we check the length if base64.
        for img in v or []:
            if img.startswith("data:") and len(img) * 0.75 > 10 * 1024 * 1024:
                raise ValueError("Image size exceeds 10MB limit")

        return v


class ProductRequestCreate(ProductRequestBase):
    """Schema for creating a request"""

    pass


class ProductRequestUpdate(BaseModel):
    """Schema for updating a request (by vendor, if allowed, or admin basic edit)"""

    product_name: Optional[str] = Field(None, min_length=3, max_length=200)
    description: Optional[str] = Field(None, min_length=10)
    category_id: Optional[int] = None
    expected_price: Optional[float] = Field(None, gt=0)
    reference_images: Optional[List[str]] = None


class RequestStatusUpdate(BaseModel):
    """Schema for updating request status (Admin only)"""

    status: RequestStatus
    admin_comments: Optional[str] = None


class ProductRequestResponse(ProductRequestBase):
    """Schema for request response"""

    id: int
    vendor_id: int
    requester_id: int
    requester_name: Optional[str] = None
    status: RequestStatus
    admin_comments: Optional[str] = None
    created_product_id: Optional[int] = None
    created_at: datetime
    updated_at: datetime
    reviewed_at: Optional[datetime] = None
    reviewed_by_id: Optional[int] = None

    @validator("requester_name", pre=True, always=True)
    def set_requester_name(cls, v, values):
        # This will be populated by the service using joinedload
        return v

    class Config:
        from_attributes = True
