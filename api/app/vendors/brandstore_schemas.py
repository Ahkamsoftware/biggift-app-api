from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field, EmailStr
from decimal import Decimal
from app.vendors.models import VendorStatus


class BrandStoreContact(BaseModel):
    """Schema for brand store contact details"""
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None


class VoucherUsageSchema(BaseModel):
    """Schema for voucher usage metrics"""
    used: Decimal = Field(default=Decimal("0.00"))
    total: Decimal = Field(default=Decimal("0.00"))
    usage_percentage: float = Field(default=0.0)


class BrandStoreMetricsSchema(BaseModel):
    """Schema for active client metrics"""
    employees: Optional[str] = None
    orders: int = 0
    voucher_usage: VoucherUsageSchema


class BrandStoreActionsSchema(BaseModel):
    """Schema for allowed actions on a brand store"""
    can_view: bool = True
    can_edit: bool = True
    can_delete: bool = True
    can_approve: Optional[bool] = None
    can_reject: Optional[bool] = None


class BrandStorePendingItem(BaseModel):
    """Schema for a pending store request"""
    id: int
    company_name: str
    contact: BrandStoreContact
    employees: Optional[str] = None
    message: Optional[str] = None
    status: VendorStatus
    requested_at: datetime
    actions: BrandStoreActionsSchema

    model_config = {"from_attributes": True}


class BrandStoreActiveItem(BaseModel):
    """Schema for an active brand store client"""
    id: str  # Business ID (BSxxx)
    company_name: str
    contact: BrandStoreContact
    metrics: BrandStoreMetricsSchema
    status: VendorStatus
    actions: BrandStoreActionsSchema

    model_config = {"from_attributes": True}


class BrandStoreListResponse(BaseModel):
    """Response schema for the brand store management module"""
    tab: str
    total: int
    items: List[Any]  # Union[BrandStorePendingItem, BrandStoreActiveItem]

class BrandStoreMetaResponse(BaseModel):
    """Response schema for brand store counts"""
    pending_count: int
    active_count: int
