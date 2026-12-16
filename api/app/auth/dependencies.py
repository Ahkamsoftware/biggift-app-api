from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.core.db import get_session
from typing import TYPE_CHECKING
from app.core.security import verify_token

if TYPE_CHECKING:
    from app.users.models import User

security = HTTPBearer(auto_error=False)


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    session: AsyncSession = Depends(get_session),
) -> "User":
    """
    Dependency to get the current authenticated user from JWT token.

    Validates:
    - Token signature and expiration
    - User exists in database
    - Permissions version matches (forces re-auth if permissions changed)

    Raises:
        HTTPException 401: If token is invalid or permissions version mismatch
    """
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )

    token = credentials.credentials
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token missing",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Verify and decode token
    payload = verify_token(token, expected_type="access")

    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Extract user_id and permissions_version from token
    user_id: int | None = payload.get("user_id")
    token_permissions_version: int | None = payload.get("permissions_version")
    jti: str | None = payload.get("jti")

    # Check if token is blacklisted
    if jti:
        from app.auth.models import JWTBlacklist

        result = await session.execute(
            select(JWTBlacklist).where(JWTBlacklist.jti == jti)
        )
        if result.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token has been revoked",
                headers={"WWW-Authenticate": "Bearer"},
            )

    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token payload",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Fetch user from database
    from app.users.models import User

    result = await session.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Validate permissions version
    if token_permissions_version != user.permissions_version:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={
                "code": "PERMISSIONS_CHANGED",
                "message": "Your permissions have been updated. Please log in again.",
            },
            headers={"WWW-Authenticate": "Bearer"},
        )

    return user


async def get_current_active_user(
    current_user: "User" = Depends(get_current_user),
    session: AsyncSession = Depends(get_session),
) -> "User":
    """
    Dependency to get current user and verify they are active.
    
    Also checks vendor status for vendor users - blocks access if vendor
    is not ACTIVE (e.g., PENDING, REJECTED, SUSPENDED).

    Raises:
        HTTPException 403: If user is not active or vendor is not active
    """
    from app.users.enums import UserStatus, UserType
    from app.vendors.models import VendorStatus

    if current_user.status != UserStatus.ACTIVE:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"User account is {current_user.status.value.lower()}",
        )
    
    # For vendor users, check if their vendor is active
    if current_user.user_type in (UserType.VENDOR_ADMIN, UserType.VENDOR_EMPLOYEE):
        from sqlalchemy import select
        from app.profiles.models import VendorProfile, EmployeeProfile
        from app.vendors.models import Vendor
        
        # Get vendor_id from profile
        vendor_id = None
        
        if current_user.user_type == UserType.VENDOR_ADMIN:
            profile_result = await session.execute(
                select(VendorProfile).where(VendorProfile.user_id == current_user.id)
            )
            profile = profile_result.scalar_one_or_none()
            if profile:
                vendor_id = profile.vendor_id
        elif current_user.user_type == UserType.VENDOR_EMPLOYEE:
            profile_result = await session.execute(
                select(EmployeeProfile).where(EmployeeProfile.user_id == current_user.id)
            )
            profile = profile_result.scalar_one_or_none()
            if profile:
                vendor_id = profile.vendor_id
        
        # Check vendor status
        if vendor_id:
            vendor_result = await session.execute(
                select(Vendor).where(Vendor.id == vendor_id)
            )
            vendor = vendor_result.scalar_one_or_none()
            
            if not vendor:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Vendor not found",
                )
            
            if vendor.status != VendorStatus.ACTIVE:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail=f"Vendor is {vendor.status.value}. Access denied.",
                )

    return current_user


async def get_current_superuser(
    current_user: "User" = Depends(get_current_active_user),
) -> "User":
    """
    Dependency to get current user and verify they are a superuser.

    Raises:
        HTTPException 403: If user is not a superuser
    """
    if not current_user.is_superuser:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions"
        )

    return current_user


async def get_optional_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(security),
    session: AsyncSession = Depends(get_session),
) -> "User | None":
    """
    Dependency to get the current user if authenticated, otherwise return None.
    Allows for guest access to certain endpoints.
    """
    if not credentials:
        return None

    try:
        return await get_current_user(credentials, session)
    except HTTPException:
        return None


# Alias for backward compatibility/clarity
get_current_user_optional = get_optional_current_user


async def get_current_user_from_token(
    token: str, expected_type: str = "access"
) -> dict:
    """
    Helper to verify a token and return payload directly.
    Used for specific token types like mfa_challenge.
    """
    payload = verify_token(token, expected_type=expected_type)
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Invalid or expired {expected_type} token",
        )
    return payload


def require_user_types(*user_types: str):
    """
    Route dependency: only these account types may call the endpoint.

        @router.post("/requests", dependencies=[Depends(require_user_types("VENDOR_ADMIN"))])

    Put it in the decorator's dependencies so it runs before the request body
    is validated: callers of the wrong type get 403, not a 422 describing the
    expected fields.
    """
    allowed = {getattr(t, "value", t) for t in user_types}

    async def checker(current_user=Depends(get_current_user)):
        user_type = getattr(current_user.user_type, "value", current_user.user_type)
        if user_type not in allowed:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not allowed for this account type",
            )
        return current_user

    return checker
