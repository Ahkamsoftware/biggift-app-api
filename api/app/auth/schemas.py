from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, EmailStr, Field, ConfigDict


from app.users.enums import UserStatus


# Token
class Token(BaseModel):
    access_token: str
    token_type: str


class TokenPair(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str


class TokenData(BaseModel):
    email: Optional[str] = None
    permissions: Optional[list[str]] = []


class RefreshTokenRequest(BaseModel):
    refresh_token: str


# Login
class LoginRequest(BaseModel):
    email: EmailStr
    password: str
    # device_id: Optional[str] = "web"  # Default to "web" if not provided


# Credentials are required: these used to default to the demo accounts, so an
# empty body ({}) logged in as the super admin and /openapi.json published the passwords.
class AdminLoginRequest(LoginRequest):
    email: EmailStr = Field(..., examples=["superadmin@biggift.com"])
    password: str = Field(..., min_length=1, examples=["your-password"])


class VendorLoginRequest(LoginRequest):
    email: EmailStr = Field(..., examples=["vendor@acmegifts.com"])
    password: str = Field(..., min_length=1, examples=["your-password"])


class EmployeeLoginRequest(LoginRequest):
    email: EmailStr = Field(..., examples=["john.doe@acmegifts.com"])
    password: str = Field(..., min_length=1, examples=["your-password"])


class CustomerLoginRequest(LoginRequest):
    email: EmailStr = Field(..., examples=["customer@example.com"])
    password: str = Field(..., min_length=1, examples=["your-password"])


class UserBasicInfo(BaseModel):
    """Basic user information for auth responses"""

    id: int
    email: str
    user_type: str
    is_superuser: bool
    permissions: List[str] = []

    class Config:
        from_attributes = True


class MinimalProfileData(BaseModel):
    """Minimal profile data for auth responses"""

    profile_type: str
    display_name: str
    company_name: Optional[str] = None


# Removed old LoginResponse, replaced with the one at the end of file


# Registration (Normal User)
class UserCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    phone: Optional[str] = None


class VendorEmployeeCreate(BaseModel):
    email: EmailStr
    password: Optional[str] = None  # Optional for invite-based flow
    full_name: str
    vendor_id: int
    employee_id: Optional[str] = None
    department: Optional[str] = None
    job_title: Optional[str] = None
    phone_number: Optional[str] = None
    manager_id: Optional[int] = None  # Employee's manager user_id
    manager_email: Optional[EmailStr] = None  # Employee's manager email (for lookup)
    send_test_mail: bool = Field(
        default=False,
        description="If True, sends invite email to test recipient instead of employee",
    )


class AdminUserCreate(BaseModel):
    email: EmailStr
    password: str
    full_name: str
    is_superuser: bool = False
    role_ids: List[int] = []
    module_names: List[str] = []


class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    full_name: Optional[str] = None
    status: Optional[UserStatus] = None
    role_ids: Optional[List[int]] = None
    password: Optional[str] = None


from app.rbac.schemas import RoleResponse
from app.profiles.schemas import AdminProfileResponse, EmployeeProfileResponse


class UserResponse(BaseModel):
    id: int
    email: EmailStr
    status: str
    user_type: str
    is_superuser: bool
    last_login_at: Optional[datetime] = None

    # Relationships
    roles: List[RoleResponse] = []
    admin_profile: Optional[AdminProfileResponse] = None
    employee_profile: Optional["EmployeeProfileResponse"] = None
    company_name: Optional[str] = None

    class Config:
        from_attributes = True


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    email: EmailStr
    otp_code: str = Field(..., min_length=6, max_length=6)
    new_password: str


class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str
    confirm_password: str


# 2FA / TOTP
class TOTPSetupResponse(BaseModel):
    secret: str
    qr_code_base64: str
    provisioning_uri: str


class TOTPVerifyRequest(BaseModel):
    token: str


class TOTPEnableResponse(BaseModel):
    backup_codes: List[str]


class LoginResponse(BaseModel):
    """Enhanced login response with 2FA support"""

    access_token: Optional[str] = None
    refresh_token: Optional[str] = None
    token_type: Optional[str] = None
    user: Optional[UserBasicInfo] = None
    profile: Optional[MinimalProfileData] = None

    # 2FA specifics
    mfa_required: bool = False
    mfa_token: Optional[str] = None  # Temporary token to complete 2FA
