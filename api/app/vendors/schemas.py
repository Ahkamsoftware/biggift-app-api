"""
Vendor Pydantic Schemas for BigWish Platform

Provides request/response schemas for vendor management endpoints.
Clean separation between public application, admin creation, and response models.
"""

from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field, EmailStr, field_validator
from app.vendors.models import VendorStatus, SubscriptionTier
import re
from decimal import Decimal
from app.core.url_safety import SafeLink


# ============================================================================
# BASE SCHEMAS
# ============================================================================


class VendorBase(BaseModel):
    """Base schema with shared vendor fields"""
    
    company_name: str = Field(..., min_length=2, max_length=200, description="Company name")
    business_address: Optional[str] = Field(None, max_length=500, description="Business address")
    

# ============================================================================
# PUBLIC APPLICATION SCHEMAS
# ============================================================================


class VendorApplySchema(BaseModel):
    """
    Schema for public vendor application (POST /vendors/apply).
    
    This is used when potential vendors apply to create a brand store.
    No authentication required. Creates vendor with status=PENDING.
    """
    
    # Required fields
    company_name: str = Field(..., min_length=2, max_length=200, description="Company name")
    contact_name: str = Field(..., min_length=2, max_length=200, description="Contact person name")
    contact_email: EmailStr = Field(..., max_length=255, description="Contact email address")
    contact_phone: str = Field(..., min_length=10, max_length=20, description="Contact phone number")
    industry: str = Field(..., min_length=2, max_length=100, description="Business industry")
    number_of_employees: str = Field(..., max_length=50, description="Company size (e.g., '1-10', '11-50')")
    business_address: str = Field(..., min_length=10, max_length=500, description="Physical business address")
    
    # Optional fields
    application_message: Optional[str] = Field(None, max_length=2000, description="Additional message from applicant")
    
    model_config = {"json_schema_extra": {
        "example": {
            "company_name": "Tech Innovations Inc",
            "contact_name": "John Smith",
            "contact_email": "john.smith@techinnovations.com",
            "contact_phone": "+1234567890",
            "industry": "Technology",
            "number_of_employees": "11-50",
            "business_address": "123 Innovation Drive, Tech City, TC 12345",
            "application_message": "We're excited to join your platform and offer our premium products."
        }
    }}


# ============================================================================
# ADMIN CREATION SCHEMAS
# ============================================================================


class VendorCreateSchema(BaseModel):
    """
    Schema for admin-initiated vendor creation (POST /vendors).
    
    Used by platform admins to directly create active vendors.
    Creates vendor with status=ACTIVE and allows setting advanced fields.
    """
    
    # Required fields
    company_name: str = Field(..., min_length=1, max_length=200, description="Company name")
    slug: str = Field(..., min_length=1, max_length=100, pattern=r"^[a-z0-9-]+$", description="URL-safe identifier")
    
    # Optional business info
    business_registration_number: Optional[str] = Field(None, max_length=100, description="Legal registration number")
    tax_id: Optional[str] = Field(None, max_length=100, description="Tax identification number")
    business_address: Optional[str] = Field(None, max_length=500, description="Business address")
    company_logo_url: SafeLink = Field(None, max_length=500, description="Logo URL")
    
    # Optional contact info (can be added later)
    contact_name: Optional[str] = Field(None, max_length=200, description="Contact person")
    contact_email: Optional[EmailStr] = Field(None, max_length=255, description="Contact email")
    contact_phone: Optional[str] = Field(None, max_length=20, description="Contact phone")
    
    # Additional info
    industry: Optional[str] = Field(None, max_length=100, description="Business industry")
    number_of_employees: Optional[str] = Field(None, max_length=50, description="Company size")
    application_message: Optional[str] = Field(None, max_length=2000, description="Additional message")
    
    # Subscription
    subscription_tier: SubscriptionTier = Field(default=SubscriptionTier.BRONZE, description="Subscription tier")
    # Metadata
    metadata: Optional[dict] = Field(None, description="Additional flexible data")
    
    model_config = {"json_schema_extra": {
        "example": {
            "company_name": "Premium Brand Store",
            "slug": "premium-brand",
            "business_registration_number": "REG-123456",
            "tax_id": "TAX-987654",
            "business_address": "456 Commerce St, Business City, BC 67890",
            "company_logo_url": "https://cdn.example.com/logos/premium-brand.png",
            "subscription_tier": "SILVER",
            "metadata": {"industry": "Retail", "onboarding_notes": "VIP client"}
        }
    }}


# ============================================================================
# UPDATE SCHEMAS
# ============================================================================


class VendorUpdateSchema(BaseModel):
    """
    Schema for updating vendor information (PATCH /vendors/{vendor_id}).
    
    All fields are optional for partial updates.
    Cannot change status through this endpoint - use dedicated endpoints.
    """
    
    company_name: Optional[str] = Field(None, min_length=1, max_length=200)
    business_registration_number: Optional[str] = Field(None, max_length=100)
    tax_id: Optional[str] = Field(None, max_length=100)
    business_address: Optional[str] = Field(None, max_length=500)
    company_logo_url: SafeLink = Field(None, max_length=500)
    contact_name: Optional[str] = Field(None, max_length=200)
    contact_email: Optional[EmailStr] = Field(None, max_length=255)
    contact_phone: Optional[str] = Field(None, max_length=20)
    industry: Optional[str] = Field(None, max_length=100)
    number_of_employees: Optional[str] = Field(None, max_length=50)
    application_message: Optional[str] = Field(None, max_length=2000)
    subscription_tier: Optional[SubscriptionTier] = None
    metadata: Optional[dict] = None


class VendorSelfUpdateSchema(BaseModel):
    """
    Schema for vendor self-service updates (PUT /vendors/me).
    
    Limited fields that vendors can update themselves.
    """
    
    business_address: Optional[str] = Field(None, max_length=500)
    company_logo_url: SafeLink = Field(None, max_length=500)
    company_description: Optional[str] = Field(None, max_length=2000)
    industry: Optional[str] = Field(None, max_length=100)
    website: SafeLink = Field(None, max_length=255)
    number_of_employees: Optional[str] = Field(None, max_length=50)
    contact_phone: Optional[str] = Field(None, max_length=20)
    
    # Thresholds (V4)
    wallet_threshold_limit: Optional[Decimal] = Field(None, ge=0)
    low_stock_notification: Optional[bool] = None


# ============================================================================
# ACTION SCHEMAS
# ============================================================================


class VendorSuspendSchema(BaseModel):
    """Schema for suspending a vendor"""
    
    reason: Optional[str] = Field(None, max_length=500, description="Reason for suspension")


class VendorRejectSchema(BaseModel):
    """Schema for rejecting a vendor application"""
    
    reason: Optional[str] = Field(None, max_length=500, description="Reason for rejection")


# ============================================================================
# RESPONSE SCHEMAS
# ============================================================================


class VendorResponseSchema(BaseModel):
    """
    Complete vendor response schema.
    
    Used for all GET endpoints and as response after create/update operations.
    """
    
    # Core identity
    id: int
    company_name: str
    slug: str
    status: VendorStatus
    subscription_tier: SubscriptionTier
    
    # Business info
    business_registration_number: Optional[str] = None
    tax_id: Optional[str] = None
    business_address: Optional[str] = None
    company_logo_url: Optional[str] = None
    company_description: Optional[str] = None
    website: Optional[str] = None
    
    # Contact info (for pending applications)
    contact_name: Optional[str] = None
    contact_email: Optional[str] = None
    contact_phone: Optional[str] = None
    industry: Optional[str] = None
    number_of_employees: Optional[str] = None
    application_message: Optional[str] = None
    
    # Thresholds (V4)
    wallet_threshold_limit: Decimal
    low_stock_notification: bool
    
    # Timestamps
    created_at: datetime
    updated_at: datetime
    
    # Approval tracking
    approved_at: Optional[datetime] = None
    approved_by_id: Optional[int] = None
    
    # Rejection tracking
    rejected_at: Optional[datetime] = None
    rejected_by_id: Optional[int] = None
    rejection_reason: Optional[str] = None
    
    # Suspension tracking
    suspended_at: Optional[datetime] = None
    suspended_by_id: Optional[int] = None
    suspension_reason: Optional[str] = None
    
    model_config = {
        "from_attributes": True,
        "json_schema_extra": {
            "example": {
                "id": 1,
                "company_name": "Tech Innovations Inc",
                "slug": "tech-innovations-inc",
                "status": "ACTIVE",
                "subscription_tier": "BRONZE",
                "business_address": "123 Innovation Drive, Tech City, TC 12345",
                "contact_name": "John Smith",
                "contact_email": "john.smith@techinnovations.com",
                "contact_phone": "+1234567890",
                "created_at": "2024-01-15T10:30:00Z",
                "updated_at": "2024-01-15T10:30:00Z"
            }
        }
    }


class VendorStatsResponseSchema(BaseModel):
    """Schema for vendor statistics"""
    
    vendor_id: int
    company_name: str
    status: str
    subscription_tier: str
    admin_count: int
    employee_count: int
    total_users: int
    total_orders: int
    total_revenue: float
    vouchers_distributed: float
    remaining_balance: float
    created_at: str


class VendorApprovalResponseSchema(BaseModel):
    """
    Response schema for vendor approval endpoint.
    
    Includes vendor details, admin credentials, and onboarding message.
    """
    
    vendor: VendorResponseSchema
    admin_email: str
    temp_password: str
    message: str
    
    model_config = {"json_schema_extra": {
        "example": {
            "vendor": {
                "id": 1,
                "company_name": "Tech Innovations Inc",
                "slug": "tech-innovations-inc",
                "status": "ACTIVE",
                "subscription_tier": "BRONZE"
            },
            "admin_email": "john.smith@techinnovations.com",
            "temp_password": "temp_secure_password_123",
            "message": "Vendor approved successfully. Admin user created with temporary password."
        }
    }}


# ============================================================================
# PRODUCT CURATION SCHEMAS
# ============================================================================


class ProductCurationCreateSchema(BaseModel):
    """Schema for curating products"""
    
    product_ids: list[int] = Field(..., min_length=1, description="List of product IDs to curate")
