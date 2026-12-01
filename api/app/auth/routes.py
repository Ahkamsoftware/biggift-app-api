from app.core.security import verify_token
from app.auth.dependencies import security
from fastapi.security import HTTPAuthorizationCredentials
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy import select, and_
from app.core.ratelimit import rate_limit
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional, List
from app.core.db import get_session
from app.auth.schemas import (
    Token,
    TokenPair,
    LoginRequest,
    AdminLoginRequest,
    VendorLoginRequest,
    EmployeeLoginRequest,
    CustomerLoginRequest,
    UserCreate,
    UserResponse,
    RefreshTokenRequest,
    LoginResponse,
    MinimalProfileData,
    UserBasicInfo,
    ForgotPasswordRequest,
    ResetPasswordRequest,
    ChangePasswordRequest,
    TOTPSetupResponse,
    TOTPVerifyRequest,
    TOTPEnableResponse,
)
from app.auth.services import AuthService, TokenService
from app.users.enums import UserType, UserStatus
from app.users.models import User
from app.core.profile_resolver import profile_resolver
from app.auth.dependencies import get_current_active_user, get_current_user_from_token
from app.rbac.services import PermissionResolver

# Initialize role-based routers
admin_router = APIRouter(prefix="/admin", tags=["Super Admin Auth"])
vendor_router = APIRouter(prefix="/vendor", tags=["Vendor Admin Auth"])
employee_router = APIRouter(prefix="/employee", tags=["Vendor Employee Auth"])
customer_router = APIRouter(tags=["Customer Auth"])

# Backward compatibility router (optional)
router = APIRouter(tags=["AUTH"])


# ============================================================================
# API Documentation Helpers
# ============================================================================

class StandardResponse(BaseModel):
    """Universal response format for BigGift API."""
    success: bool = Field(..., description="Whether the operation was successful")
    message: str = Field(..., description="Human-readable response message")
    data: Optional[dict] = Field(default=None, description="Response payload (if applicable)")

# Standard status code responses
COMMON_RESPONSES = {
    400: {"description": "Validation Error"},
    401: {"description": "Unauthorized"},
    404: {"description": "Not Found"},
    500: {"description": "Internal Server Error"},
}


@customer_router.post(
    "/register",
    response_model=UserResponse,
    responses={
        200: {"description": "Registration successful", "model": StandardResponse},
        **COMMON_RESPONSES,
    },
    dependencies=[Depends(rate_limit(5, 60))],
    summary="Register new customer account",
    description="Create a new customer account on the BigGift platform.",
)
async def register(user_in: UserCreate, session: AsyncSession = Depends(get_session)):
    """Register a new customer."""
    service = AuthService(session)
    return await service.register_customer(user_in)


# Helper to handle login response
async def _handle_login_response(
    token_response, user, mfa_required, mfa_token, login_data, session, token_service
):
    if mfa_required:
        return LoginResponse(
            mfa_required=True,
            mfa_token=mfa_token,
        )

    # Get minimal profile data
    profile_data = await profile_resolver.get_minimal_profile_data(user, session)

    # Create refresh token
    refresh_token = await token_service.create_refresh_token_for_user(
        user_id=user.id, device_id="web"
    )

    # Get usage permissions
    user_permissions = await PermissionResolver.resolve_user_permissions(session, user)

    # Prepare user info
    user_info = UserBasicInfo.model_validate(user)
    user_info.permissions = user_permissions

    return LoginResponse(
        access_token=token_response.access_token,
        refresh_token=refresh_token,
        token_type="bearer",
        user=user_info,
        profile=MinimalProfileData(**profile_data),
    )


@customer_router.post(
    "/login",
    response_model=LoginResponse,
    responses={
        200: {"description": "Login successful", "model": StandardResponse},
        **COMMON_RESPONSES,
    },
    dependencies=[Depends(rate_limit(5, 60))],
    summary="Customer login",
    description="Authenticate customer and receive JWT tokens.",
)
async def login_customer(
    login_data: CustomerLoginRequest, session: AsyncSession = Depends(get_session)
):
    """Login for Customers only."""
    auth_service = AuthService(session)
    token_service = TokenService(session)

    token_response, user, mfa_required, mfa_token = await auth_service.authenticate(
        email=login_data.email,
        password=login_data.password,
        allowed_types=[UserType.NORMAL_USER],
    )

    return await _handle_login_response(
        token_response,
        user,
        mfa_required,
        mfa_token,
        login_data,
        session,
        token_service,
    )


@admin_router.post(
    "/login",
    response_model=LoginResponse,
    responses={
        200: {"description": "Login successful", "model": StandardResponse},
        **COMMON_RESPONSES,
    },
    dependencies=[Depends(rate_limit(5, 60))],
    summary="Super Admin Login",
    description="Authenticate platform super/sub admin and receive JWT tokens.",
)
async def login_admin(
    login_data: AdminLoginRequest, session: AsyncSession = Depends(get_session)
):
    """Login for Admins/Superadmins."""
    auth_service = AuthService(session)
    token_service = TokenService(session)

    token_response, user, mfa_required, mfa_token = await auth_service.authenticate(
        email=login_data.email,
        password=login_data.password,
        allowed_types=[UserType.ADMIN, UserType.SUPER_ADMIN],
    )

    return await _handle_login_response(
        token_response,
        user,
        mfa_required,
        mfa_token,
        login_data,
        session,
        token_service,
    )


@vendor_router.post(
    "/login",
    response_model=LoginResponse,
    responses={
        200: {"description": "Login successful", "model": StandardResponse},
        **COMMON_RESPONSES,
    },
    dependencies=[Depends(rate_limit(5, 60))],
    summary="Vendor Admin Login",
    description="Authenticate vendor store administrator and receive JWT tokens.",
)
async def login_vendor(
    login_data: VendorLoginRequest, session: AsyncSession = Depends(get_session)
):
    """Login for Vendors only."""
    auth_service = AuthService(session)
    token_service = TokenService(session)

    token_response, user, mfa_required, mfa_token = await auth_service.authenticate(
        email=login_data.email,
        password=login_data.password,
        allowed_types=[UserType.VENDOR_ADMIN],
    )

    return await _handle_login_response(
        token_response,
        user,
        mfa_required,
        mfa_token,
        login_data,
        session,
        token_service,
    )


@employee_router.post(
    "/login",
    response_model=LoginResponse,
    responses={
        200: {"description": "Login successful", "model": StandardResponse},
        **COMMON_RESPONSES,
    },
    dependencies=[Depends(rate_limit(5, 60))],
    summary="Vendor Employee Login",
    description="Authenticate vendor staff member and receive JWT tokens.",
)
async def login_employee(
    login_data: EmployeeLoginRequest, session: AsyncSession = Depends(get_session)
):
    """Login for Vendor Employees only."""
    auth_service = AuthService(session)
    token_service = TokenService(session)

    token_response, user, mfa_required, mfa_token = await auth_service.authenticate(
        email=login_data.email,
        password=login_data.password,
        allowed_types=[UserType.VENDOR_EMPLOYEE],
    )

    return await _handle_login_response(
        token_response,
        user,
        mfa_required,
        mfa_token,
        login_data,
        session,
        token_service,
    )


# Common handler for refresh
async def refresh_tokens(
    refresh_request: RefreshTokenRequest, session: AsyncSession = Depends(get_session)
):
    """
    Refresh access and refresh tokens.
    """
    token_service = TokenService(session)

    new_access_token, new_refresh_token = await token_service.rotate_refresh_token(
        old_token=refresh_request.refresh_token, device_id="web"
    )

    return TokenPair(
        access_token=new_access_token,
        refresh_token=new_refresh_token,
        token_type="bearer",
    )


# Common handler for logout
async def logout(
    refresh_request: RefreshTokenRequest,
    session: AsyncSession = Depends(get_session),
    credentials: HTTPAuthorizationCredentials = Depends(security),
):
    """Logout by revoking the refresh token and blacklisting the access token."""
    token_service = TokenService(session)

    # 1. Revoke refresh token
    await token_service.revoke_refresh_token(refresh_request.refresh_token)

    # 2. Blacklist access token
    if credentials:
        token = credentials.credentials
        payload = verify_token(token, expected_type="access")
        if payload:
            jti = payload.get("jti")
            exp = payload.get("exp")
            if jti and exp:
                await token_service.blacklist_token(jti, exp)

    return {"message": "Logged out successfully"}


# Common handler for forgot password
async def forgot_password(
    request: ForgotPasswordRequest, session: AsyncSession = Depends(get_session)
):
    auth_service = AuthService(session)
    await auth_service.request_password_reset(request.email)
    return {
        "message": "An OTP has been successfully sent to your email for password reset."
    }


# Common handler for reset password
async def reset_password(
    request: ResetPasswordRequest, session: AsyncSession = Depends(get_session)
):
    auth_service = AuthService(session)
    success = await auth_service.reset_password_with_otp(
        email=request.email,
        otp_code=request.otp_code,
        new_password=request.new_password,
    )
    if not success:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired OTP, or account not found.",
        )
    return {"message": "Password reset successfully."}


# Common handler for change password
async def change_password(
    request: ChangePasswordRequest,
    current_user: User = Depends(get_current_active_user),
    session: AsyncSession = Depends(get_session),
):
    if request.new_password != request.confirm_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password and confirmation do not match.",
        )

    auth_service = AuthService(session)
    await auth_service.change_password(
        user=current_user,
        current_password=request.current_password,
        new_password=request.new_password,
    )
    return {"message": "Password updated successfully."}


def register_common_routes(router: APIRouter, role_name: str):
    """Helper to attach common auth routes to role-specific routers."""
    
    router.post(
        "/refresh",
        response_model=TokenPair,
        responses={200: {"model": StandardResponse}, **COMMON_RESPONSES},
        summary=f"{role_name} Refresh Tokens",
        description="Rotate and refresh JWT token pair before expiration.",
        openapi_extra={"security": [{"HTTPBearer": []}]},
    )(refresh_tokens)

    router.post(
        "/logout",
        responses={200: {"model": StandardResponse}, **COMMON_RESPONSES},
        summary=f"{role_name} Logout",
        description="Securely logout by revoking tokens and blacklisting access token.",
        openapi_extra={"security": [{"HTTPBearer": []}]},
    )(logout)

    router.post(
        "/forgot-password",
        responses={200: {"model": StandardResponse}, **COMMON_RESPONSES},
        dependencies=[Depends(rate_limit(3, 3600))],
        summary=f"{role_name} Forgot Password",
        description="Initiate password reset flow by requesting OTP via email.",
    )(forgot_password)

    router.post(
        "/reset-password",
        responses={200: {"model": StandardResponse}, **COMMON_RESPONSES},
        dependencies=[Depends(rate_limit(5, 3600))],
        summary=f"{role_name} Reset Password",
        description="Complete password reset using OTP received via email.",
    )(reset_password)

    router.post(
        "/change-password",
        responses={200: {"model": StandardResponse}, **COMMON_RESPONSES},
        summary=f"{role_name} Change Password",
        description="Update password for the currently logged-in user.",
        openapi_extra={"security": [{"HTTPBearer": []}]},
    )(change_password)


# Register common routes for each role
register_common_routes(admin_router, "Super Admin")
register_common_routes(vendor_router, "Vendor Admin")
register_common_routes(employee_router, "Vendor Employee")
register_common_routes(customer_router, "Customer")


@router.get("/temp-fix-user-8")
async def temp_fix_user_8(session: AsyncSession = Depends(get_session)):
    """Temporary endpoint to fix user 8 permissions."""
    from app.rbac.models import Role, Permission, RolePermission, UserRole
    from app.rbac.enums import RoleScope
    from app.users.models import User

    # 1. Ensure VENDOR_ADMIN role exists
    result = await session.execute(select(Role).where(Role.code == "VENDOR_ADMIN"))
    role = result.scalar_one_or_none()
    if not role:
        role = Role(
            name="Vendor Admin",
            code="VENDOR_ADMIN",
            scope=RoleScope.VENDOR,
            description="Default role for vendor store administrators"
        )
        session.add(role)
        await session.flush()

    # 2. Grant permissions
    for code in ["EMPLOYEE_MANAGE", "EMPLOYEE_VIEW"]:
        p_res = await session.execute(select(Permission).where(Permission.code == code))
        perm = p_res.scalar_one_or_none()
        if perm:
            rp_res = await session.execute(
                select(RolePermission).where(
                    and_(RolePermission.role_id == role.id, RolePermission.permission_id == perm.id)
                )
            )
            if not rp_res.scalar_one_or_none():
                session.add(RolePermission(role_id=role.id, permission_id=perm.id))
    
    # 3. Assign to User 8
    u_res = await session.execute(select(User).where(User.id == 8))
    user = u_res.scalar_one_or_none()
    if user:
        ur_res = await session.execute(
            select(UserRole).where(
                and_(UserRole.user_id == user.id, UserRole.role_id == role.id)
            )
        )
        if not ur_res.scalar_one_or_none():
            session.add(UserRole(user_id=user.id, role_id=role.id))
            user.permissions_version += 1
    
    await session.commit()
    return {"message": "User 8 fixed successfully"}


# # 2FA / TOTP Endpoints


# @router.post(
#     "/2fa/setup",
#     response_model=TOTPSetupResponse,
#     tags=["AUTH - CUSTOMER", "AUTH - ADMIN", "AUTH - VENDOR ADMIN"],
#     summary="Setup two-factor authentication (2FA)",
#     description="Initialize TOTP-based two-factor authentication for enhanced security.",
# )
# async def setup_2fa(
#     current_user: User = Depends(get_current_active_user),
#     session: AsyncSession = Depends(get_session),
# ):
#     """Initiate TOTP setup."""
#     auth_service = AuthService(session)
#     secret, qr_code, uri = await auth_service.setup_totp(current_user.id)
#     return TOTPSetupResponse(
#         secret=secret, qr_code_base64=qr_code, provisioning_uri=uri
#     )


# @router.post(
#     "/2fa/verify-and-enable",
#     response_model=TOTPEnableResponse,
#     tags=["AUTH - CUSTOMER", "AUTH - ADMIN", "AUTH - VENDOR ADMIN"],
#     summary="Verify and enable 2FA",
#     description="Verify TOTP token and permanently enable two-factor authentication.",
# )
# async def verify_and_enable_2fa(
#     verify_data: TOTPVerifyRequest,
#     current_user: User = Depends(get_current_active_user),
#     session: AsyncSession = Depends(get_session),
# ):
#     """Verify first token and enable 2FA."""
#     auth_service = AuthService(session)
#     backup_codes = await auth_service.verify_and_enable_totp(
#         current_user.id, verify_data.token
#     )
#     return TOTPEnableResponse(backup_codes=backup_codes)


# @router.post(
#     "/2fa/login",
#     response_model=LoginResponse,
#     tags=["AUTH - CUSTOMER", "AUTH - ADMIN", "AUTH - VENDOR ADMIN", "AUTH - VENDOR EMPLOYEE"],
#     summary="Complete MFA login challenge",
#     description="Complete authentication by verifying TOTP code (second factor).",
# )
# async def login_mfa_complete(
#     verify_data: TOTPVerifyRequest,
#     mfa_token: str = Query(...),
#     device_id: str = Query("web"),
#     session: AsyncSession = Depends(get_session),
# ):
#     """Complete login after MFA challenge."""
#     # 1. Verify mfa_token
#     payload = await get_current_user_from_token(
#         mfa_token, expected_type="mfa_challenge"
#     )
#     user_id = payload.get("user_id")

#     auth_service = AuthService(session)
#     token_service = TokenService(session)

#     # 2. Verify TOTP
#     if user_id is None:
#         raise HTTPException(
#             status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid mfa_token"
#         )
#     if not await auth_service.verify_totp_login(user_id, verify_data.token):
#         raise HTTPException(
#             status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid TOTP token"
#         )

#     # 3. Finalize Login
#     token_response, user = await auth_service.login_with_mfa(user_id)

#     # Get minimal profile data
#     profile_data = await profile_resolver.get_minimal_profile_data(user, session)

#     # Create refresh token
#     refresh_token = await token_service.create_refresh_token_for_user(
#         user_id=user.id, device_id=device_id
#     )

#     return LoginResponse(
#         access_token=token_response.access_token,
#         refresh_token=refresh_token,
#         token_type="bearer",
#         user=UserBasicInfo.model_validate(user),
#         profile=MinimalProfileData(**profile_data),
#     )
