"""
FastAPI dependencies for profile resolution.
"""

from fastapi import Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.auth.dependencies import get_current_user
from app.users.models import User
from app.core.profile_resolver import profile_resolver, ProfileType


async def get_current_user_profile(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
) -> ProfileType:
    """
    Dependency to get the current user's profile.

    This automatically resolves the correct profile type based on user_type.
    Use this in endpoints that need profile data.

    Usage:
        @router.get("/some-endpoint")
        async def endpoint(profile: ProfileType = Depends(get_current_user_profile)):
            # profile is automatically resolved and typed
            ...

    Returns:
        Profile object (AdminProfile, VendorProfile, etc.)

    Raises:
        ProfileNotFoundError: If profile doesn't exist
        HTTPException: If user is not authenticated
    """
    return await profile_resolver.resolve(current_user, db)
