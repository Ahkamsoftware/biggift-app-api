"""
Custom exceptions for Profile system.
"""

from app.users.enums import UserType


class ProfileError(Exception):
    """Base exception for profile-related errors"""

    pass


class ProfileNotFoundError(ProfileError):
    """Raised when a profile cannot be found for a user"""

    def __init__(self, user_id: int, user_type: UserType):
        self.user_id = user_id
        self.user_type = user_type
        super().__init__(
            f"Profile not found for user_id={user_id} with user_type={user_type.value}"
        )


class ProfileMappingError(ProfileError):
    """Raised when profile type doesn't match user type (data corruption)"""

    def __init__(self, user_id: int, expected_profile: str, found_profile: str):
        self.user_id = user_id
        self.expected_profile = expected_profile
        self.found_profile = found_profile
        super().__init__(
            f"Profile mapping corruption detected for user_id={user_id}: "
            f"expected {expected_profile}, found {found_profile}"
        )


class ProfileCreationError(ProfileError):
    """Raised when profile creation fails"""

    def __init__(self, user_id: int, reason: str):
        self.user_id = user_id
        self.reason = reason
        super().__init__(f"Failed to create profile for user_id={user_id}: {reason}")


class ProfileAlreadyExistsError(ProfileError):
    """Raised when attempting to create a duplicate profile"""

    def __init__(self, user_id: int):
        self.user_id = user_id
        super().__init__(f"Profile already exists for user_id={user_id}")
