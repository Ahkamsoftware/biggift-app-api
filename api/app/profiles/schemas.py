"""
Pydantic schemas for Profile models.
"""

from datetime import datetime, date
from decimal import Decimal
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, Dict, Any, List
from app.vendors.models import SubscriptionTier


# ============================================================================
# AdminProfile Schemas
# ============================================================================


class AdminProfileBase(BaseModel):
    """Base schema for AdminProfile"""

    display_name: str = Field(..., min_length=1, max_length=200)
    title: Optional[str] = Field(None, max_length=100)
    department: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    bio: Optional[str] = None
    location: Optional[str] = Field(None, max_length=255)
    managed_organization_id: Optional[int] = None
    admin_settings: Optional[Dict[str, Any]] = None


class AdminProfileCreate(AdminProfileBase):
    """Schema for creating AdminProfile"""

    pass


class AdminProfileUpdate(BaseModel):
    """Schema for updating AdminProfile"""

    display_name: Optional[str] = Field(None, min_length=1, max_length=200)
    title: Optional[str] = Field(None, max_length=100)
    department: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=20)
    bio: Optional[str] = None
    location: Optional[str] = Field(None, max_length=255)
    managed_organization_id: Optional[int] = None
    admin_settings: Optional[Dict[str, Any]] = None


class AdminProfileResponse(AdminProfileBase):
    """Schema for AdminProfile response"""

    id: int
    user_id: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ============================================================================
# VendorProfile Schemas
# ============================================================================


class VendorProfileBase(BaseModel):
    """Base schema for VendorProfile"""

    company_name: str = Field(..., min_length=1, max_length=200)
    business_registration_number: Optional[str] = Field(None, max_length=100)
    tax_id: Optional[str] = Field(None, max_length=100)
    business_address: Optional[str] = None
    company_logo_url: Optional[str] = Field(None, max_length=500)
    payment_terms: Optional[Dict[str, Any]] = None
    bank_details: Optional[Dict[str, Any]] = None
    vendor_tier: SubscriptionTier = SubscriptionTier.BRONZE
    is_verified: bool = False


class VendorProfileCreate(VendorProfileBase):
    """Schema for creating VendorProfile"""

    pass


class VendorProfileUpdate(BaseModel):
    """Schema for updating VendorProfile"""

    company_name: Optional[str] = Field(None, min_length=1, max_length=200)
    business_registration_number: Optional[str] = Field(
        None, min_length=1, max_length=100
    )
    tax_id: Optional[str] = Field(None, min_length=1, max_length=100)
    business_address: Optional[str] = None
    company_logo_url: Optional[str] = Field(None, max_length=500)
    payment_terms: Optional[Dict[str, Any]] = None
    bank_details: Optional[Dict[str, Any]] = None
    vendor_tier: Optional[SubscriptionTier] = None
    is_verified: Optional[bool] = None


class VendorProfileResponse(VendorProfileBase):
    """Schema for VendorProfile response"""

    id: int
    user_id: int
    verified_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ============================================================================
# EmployeeProfile Schemas
# ============================================================================


class EmployeeProfileBase(BaseModel):
    """Base schema for EmployeeProfile"""

    vendor_id: int
    employee_id: Optional[str] = Field(None, max_length=50)
    full_name: str = Field(..., min_length=1, max_length=200)
    department: Optional[str] = Field(None, max_length=100)
    job_title: Optional[str] = Field(None, max_length=100)
    manager_id: Optional[int] = None
    hire_date: Optional[date] = None
    work_location: Optional[str] = Field(None, max_length=200)
    wallet_settings: Optional[Dict[str, Any]] = None


class EmployeeProfileCreate(EmployeeProfileBase):
    """Schema for creating EmployeeProfile"""

    pass


class EmployeeProfileUpdate(BaseModel):
    """Schema for updating EmployeeProfile"""

    vendor_id: Optional[int] = None
    employee_id: Optional[str] = Field(None, max_length=50)
    full_name: Optional[str] = Field(None, min_length=1, max_length=200)
    department: Optional[str] = Field(None, max_length=100)
    job_title: Optional[str] = Field(None, max_length=100)
    manager_id: Optional[int] = None
    hire_date: Optional[date] = None
    work_location: Optional[str] = Field(None, max_length=200)
    wallet_settings: Optional[Dict[str, Any]] = None


class EmployeeSelfProfileUpdate(BaseModel):
    """
    What an employee may change on their own profile (PUT /customer/profile/me).

    Company (vendor_id), employee ID, manager, department, job title and wallet
    settings are set by the company admin and must not be self-editable: vendor_id
    in particular is the tenant boundary. Any other field sent is ignored.
    """

    full_name: Optional[str] = Field(None, min_length=1, max_length=200)


class EmployeeProfileResponse(EmployeeProfileBase):
    """Schema for EmployeeProfile response"""

    id: int
    user_id: int
    current_balance: Decimal = Decimal("0.00")
    total_spent: Decimal = Decimal("0.00")
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class EmployeeDetailedResponse(BaseModel):
    """
    Consolidated view for an employee.
    Includes User data, Profile data, Wallet balance, and Order history.
    """

    id: int  # user_id
    email: str
    full_name: str
    status: str
    user_type: str

    # Profile Data
    department: Optional[str] = None
    job_title: Optional[str] = None
    employee_id: Optional[str] = None
    work_location: Optional[str] = None

    # Financial Data
    current_balance: Decimal = Decimal("0.00")
    total_points_allocated: Decimal = Decimal("0.00")
    total_spent: Decimal = Decimal("0.00")

    # Relationships (Optional based on inclusion)
    recent_orders: List[Dict[str, Any]] = []

    model_config = ConfigDict(from_attributes=True)


# ============================================================================
# UserProfile Schemas
# ============================================================================


class UserProfileBase(BaseModel):
    """Base schema for UserProfile"""

    full_name: str = Field(..., min_length=1, max_length=200)
    phone_number: Optional[str] = Field(None, max_length=20)
    default_shipping_address_id: Optional[int] = None
    default_billing_address_id: Optional[int] = None
    gift_preferences: Optional[Dict[str, Any]] = None
    corporate_affiliation: Optional[str] = Field(None, max_length=200)
    loyalty_points: int = 0


class UserProfileCreate(UserProfileBase):
    """Schema for creating UserProfile"""

    pass


class UserProfileUpdate(BaseModel):
    """Schema for updating UserProfile"""

    full_name: Optional[str] = Field(None, min_length=1, max_length=200)
    phone_number: Optional[str] = Field(None, max_length=20)
    default_shipping_address_id: Optional[int] = None
    default_billing_address_id: Optional[int] = None
    gift_preferences: Optional[Dict[str, Any]] = None
    corporate_affiliation: Optional[str] = Field(None, max_length=200)
    loyalty_points: Optional[int] = None


class UserProfileResponse(UserProfileBase):
    """Schema for UserProfile response"""

    id: int
    user_id: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ============================================================================
# Minimal Profile Response (for Auth)
# ============================================================================


class MinimalProfileResponse(BaseModel):
    """
    Minimal profile data returned in auth responses.
    Used for routing and display purposes only.
    """

    profile_type: str  # "admin", "vendor", "employee", "user"
    display_name: str
    company_name: Optional[str] = None  # Only for vendor/employee

    model_config = ConfigDict(from_attributes=True)


# ============================================================================
# Address Schemas
# ============================================================================


class AddressBase(BaseModel):
    """Base schema for User addresses"""

    label: Optional[str] = Field(None, max_length=50)
    full_name: str = Field(..., max_length=200)
    phone: str = Field(..., max_length=20)
    line1: str = Field(..., max_length=255)
    line2: Optional[str] = Field(None, max_length=255)
    city: str = Field(..., max_length=100)
    state: str = Field(..., max_length=100)
    pincode: str = Field(..., max_length=20)
    country: str = Field("India", max_length=100)
    is_default: bool = False


class AddressCreate(AddressBase):
    """Schema for creating an address"""

    pass


class AddressUpdate(BaseModel):
    """Schema for updating an address"""

    label: Optional[str] = Field(None, max_length=50)
    full_name: Optional[str] = Field(None, max_length=200)
    phone: Optional[str] = Field(None, max_length=20)
    line1: Optional[str] = Field(None, max_length=255)
    line2: Optional[str] = Field(None, max_length=255)
    city: Optional[str] = Field(None, max_length=100)
    state: Optional[str] = Field(None, max_length=100)
    pincode: Optional[str] = Field(None, max_length=20)
    country: Optional[str] = Field(None, max_length=100)
    is_default: Optional[bool] = None


class AddressResponse(AddressBase):
    """Schema for address response"""

    id: int
    user_id: int
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)

# ============================================================================
# Rewards & Dashboard Schemas
# ============================================================================


class RewardTransaction(BaseModel):
    """Schema for a single reward/wallet transaction."""

    id: int
    type: str  # CREDIT/DEBIT
    amount: Decimal
    reason: str
    description: Optional[str] = None
    created_at: datetime


class RewardsResponse(BaseModel):
    """Consolidated rewards dashboard response."""

    current_wallet_balance: Decimal = Decimal("0.00")
    loyalty_points: int = 0
    active_vouchers_count: int = 0
    recent_transactions: List[RewardTransaction] = []
