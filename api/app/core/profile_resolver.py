"""
Profile Resolver - Centralized Profile Resolution Infrastructure

This is the HEART of the profile system. It eliminates all conditional
logic (if user_type == ...) from the codebase by providing a single,
centralized way to resolve profiles.

Usage:
    from app.core.profile_resolver import profile_resolver

    profile = await profile_resolver.resolve(user, db)
    # Done. No conditionals. No type checking.
"""

import logging
from typing import TYPE_CHECKING, Type, Union, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from functools import lru_cache

from app.users.models import User
from app.users.enums import UserType

# Defer imports to avoid circular dependency
# from app.profiles.models import ...

from app.profiles.exceptions import (
    ProfileNotFoundError,
    ProfileMappingError,
)

logger = logging.getLogger(__name__)

if TYPE_CHECKING:
    from app.profiles.models import (
        AdminProfile,
        VendorProfile,
        EmployeeProfile,
        UserProfile,
    )

    # Type alias for all profile types
    ProfileType = Union[AdminProfile, VendorProfile, EmployeeProfile, UserProfile]
else:
    ProfileType = object  # Placeholder for runtime checks matching types locally


class ProfileResolver:
    """
    Centralized profile resolution service.

    Responsibilities:
    1. Map user_type to correct ProfileModel
    2. Load profile from database
    3. Cache profiles for performance
    4. Handle errors safely and loudly

    This class ensures that profile resolution logic exists in ONE place only.
    """

    # Mapping moved to _get_profile_mapping() to avoid circular imports

    # Reverse mapping for frontend (simplified)
    PROFILE_TYPE_NAMES = {
        UserType.SUPER_ADMIN: "admin",
        UserType.ADMIN: "admin",
        UserType.VENDOR_ADMIN: "vendor",
        UserType.VENDOR_EMPLOYEE: "employee",
        UserType.NORMAL_USER: "user",
    }

    def __init__(self):
        """Initialize the resolver with an empty cache"""
        self._cache = {}  # Simple in-memory cache: {user_id: profile}
        self._cache_ttl = 300  # 5 minutes (not implemented yet, for future)

    async def resolve(
        self, user: User, db: AsyncSession, use_cache: bool = True
    ) -> ProfileType:
        """
        Resolve profile for a user.

        Args:
            user: User object
            db: Database session
            use_cache: Whether to use cache (default: True)

        Returns:
            Profile object (AdminProfile, VendorProfile, etc.)

        Raises:
            ProfileNotFoundError: If profile doesn't exist
            ProfileMappingError: If profile type doesn't match user type
        """
        # Check cache first
        if use_cache and user.id in self._cache:
            logger.debug(f"Profile cache HIT for user_id={user.id}")
            return self._cache[user.id]

        logger.debug(f"Profile cache MISS for user_id={user.id}, loading from DB")

        # Get the correct profile model for this user type
        profile_model = self._get_profile_model(user.user_type)

        # Query database for profile
        result = await db.execute(
            select(profile_model).where(profile_model.user_id == user.id)
        )
        profile = result.scalar_one_or_none()

        # Handle missing profile
        if not profile:
            logger.error(
                f"Profile not found for user_id={user.id}, user_type={user.user_type.value}",
                extra={
                    "user_id": user.id,
                    "user_type": user.user_type.value,
                    "expected_profile": profile_model.__name__,
                },
            )
            raise ProfileNotFoundError(user.id, user.user_type)

        # Verify profile type matches (detect corruption)
        self._verify_profile_mapping(user, profile)

        # Cache the profile
        if use_cache:
            self._cache[user.id] = profile
            logger.debug(f"Cached profile for user_id={user.id}")

        return profile

    async def resolve_by_id(
        self, user_id: int, db: AsyncSession, use_cache: bool = True
    ) -> ProfileType:
        """
        Resolve profile by user_id.

        Args:
            user_id: User ID
            db: Database session
            use_cache: Whether to use cache (default: True)

        Returns:
            Profile object

        Raises:
            ProfileNotFoundError: If user or profile doesn't exist
        """
        # First, get the user
        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()

        if not user:
            logger.error(f"User not found for user_id={user_id}")
            raise ProfileNotFoundError(user_id, UserType.NORMAL_USER)  # Dummy type

        # Use the main resolve method
        return await self.resolve(user, db, use_cache=use_cache)

    async def get_minimal_profile_data(self, user: User, db: AsyncSession) -> dict:
        """
        Get minimal profile data for auth responses.

        Returns:
            dict with profile_type, display_name, company_name (if applicable)
        """
        profile = await self.resolve(user, db)

        # Get profile type name for frontend
        profile_type = self.PROFILE_TYPE_NAMES.get(user.user_type, "user")

        # Extract display name based on profile type
        company_name = None
        display_name = "Unknown"

        # Local imports
        from app.profiles.models import (
            AdminProfile,
            VendorProfile,
            EmployeeProfile,
            UserProfile,
        )

        if isinstance(profile, AdminProfile):
            display_name = profile.display_name
        elif isinstance(profile, VendorProfile):
            display_name = profile.display_name
            # Get company name from vendor
            from app.vendors.models import Vendor
            result = await db.execute(
                select(Vendor).where(Vendor.id == profile.vendor_id)
            )
            vendor = result.scalar_one_or_none()
            company_name = vendor.company_name if vendor else None
        elif isinstance(profile, EmployeeProfile):
            display_name = profile.full_name
            # Get company name from vendor
            from app.vendors.models import Vendor
            result = await db.execute(
                select(Vendor).where(Vendor.id == profile.vendor_id)
            )
            vendor = result.scalar_one_or_none()
            company_name = vendor.company_name if vendor else None
        elif isinstance(profile, UserProfile):
            display_name = profile.full_name

        return {
            "profile_type": profile_type,
            "display_name": display_name,
            "company_name": company_name,
        }

    def invalidate_cache(self, user_id: int) -> None:
        """
        Invalidate cached profile for a user.

        Call this when profile is updated.

        Args:
            user_id: User ID to invalidate
        """
        if user_id in self._cache:
            del self._cache[user_id]
            logger.debug(f"Invalidated profile cache for user_id={user_id}")

    def clear_cache(self) -> None:
        """Clear entire profile cache"""
        self._cache.clear()
        logger.info("Cleared entire profile cache")

    def _get_profile_mapping(self):
        from app.profiles.models import (
            AdminProfile,
            VendorProfile,
            EmployeeProfile,
            UserProfile,
        )

        return {
            UserType.SUPER_ADMIN: AdminProfile,
            UserType.ADMIN: AdminProfile,
            UserType.VENDOR_ADMIN: VendorProfile,
            UserType.VENDOR_EMPLOYEE: EmployeeProfile,
            UserType.NORMAL_USER: UserProfile,
        }

    def _get_profile_model(self, user_type: UserType) -> Type:
        """
        Get the correct profile model for a user type.
        """
        profile_model = self._get_profile_mapping().get(user_type)

        if not profile_model:
            logger.error(
                f"No profile model mapped for user_type={user_type.value}",
                extra={"user_type": user_type.value},
            )
            raise ValueError(f"No profile model mapped for user_type={user_type.value}")

        return profile_model

    def _verify_profile_mapping(self, user: User, profile: ProfileType) -> None:
        """
        Verify that profile type matches user type.

        This detects data corruption where a user has the wrong profile type.

        Args:
            user: User object
            profile: Profile object

        Raises:
            ProfileMappingError: If profile type doesn't match user type
        """
        expected_model = self._get_profile_model(user.user_type)
        actual_model = type(profile)

        if actual_model != expected_model:
            logger.critical(
                f"PROFILE MAPPING CORRUPTION DETECTED: "
                f"user_id={user.id}, user_type={user.user_type.value}, "
                f"expected={expected_model.__name__}, found={actual_model.__name__}",
                extra={
                    "user_id": user.id,
                    "user_type": user.user_type.value,
                    "expected_profile": expected_model.__name__,
                    "found_profile": actual_model.__name__,
                    "severity": "CRITICAL",
                },
            )
            raise ProfileMappingError(
                user.id, expected_model.__name__, actual_model.__name__
            )


# Global singleton instance
profile_resolver = ProfileResolver()


# Convenience function for dependency injection
def get_profile_resolver() -> ProfileResolver:
    """Get the global profile resolver instance"""
    return profile_resolver
