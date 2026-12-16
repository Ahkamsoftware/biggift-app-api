"""
Theme Ownership & Visibility Service

Handles theme access control, tenant isolation, and visibility rules.
"""

from typing import Optional, List
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import and_, or_, select
from datetime import datetime

from app.themes.models import Theme
from app.themes.enums import ThemeType, ThemeStatus, ThemeVisibility
from app.users.models import User
from app.users.enums import UserType


# platform admins (SUPER_ADMIN included) see every theme, drafts too
_ADMIN_TYPES = (UserType.ADMIN, UserType.SUPER_ADMIN)

class ThemeVisibilityService:
    """
    Service for determining theme visibility based on user role and theme settings.

    Rules:
    - Platform themes: Visible to all (if published)
    - Vendor themes: Only visible to vendor employees
    - Campaign themes: Only visible during campaign period
    """

    @staticmethod
    def get_visible_themes_stmt(
        user: Optional[User],
        status_filter: Optional[ThemeStatus] = None,
    ):
        """
        Build query for themes visible to the given user.
        Guest users (user=None) see the same as NORMAL_USER.
        """
        base_stmt = select(Theme)

        # Default to published themes for normal and guest users
        if status_filter is None:
            if user is None or user.user_type == UserType.NORMAL_USER:
                status_filter = ThemeStatus.PUBLISHED

        # Apply status filter if provided
        if status_filter:
            base_stmt = base_stmt.where(Theme.status == status_filter)

        now = datetime.utcnow()

        # Visibility rules based on user type
        if user is None:
            # Guest users see:
            # 1. Published platform themes
            # 2. Active campaign themes
            return base_stmt.where(
                or_(
                    and_(
                        Theme.theme_type == ThemeType.PLATFORM,
                        Theme.status == ThemeStatus.PUBLISHED,
                        Theme.visibility == ThemeVisibility.PUBLIC,
                    ),
                    and_(
                        Theme.theme_type == ThemeType.CAMPAIGN,
                        Theme.status == ThemeStatus.PUBLISHED,
                        Theme.campaign_start_date.is_not(None),
                        Theme.campaign_end_date.is_not(None),
                        Theme.campaign_start_date <= now,
                        Theme.campaign_end_date >= now,
                    ),
                )
            )

        if user.user_type in _ADMIN_TYPES:
            # Admins see everything
            return base_stmt

        elif (
            user.user_type == UserType.VENDOR_ADMIN
            or user.user_type == UserType.VENDOR_EMPLOYEE
        ):
            # Vendor users see:
            # 1. Published platform themes
            # 2. All their own vendor themes
            # 3. Active campaign themes

            vendor_id = user.profile.vendor_id if user.profile else None

            if not vendor_id:
                # Vendor user without vendor assignment - only see platform themes
                return base_stmt.where(
                    and_(
                        Theme.theme_type == ThemeType.PLATFORM,
                        Theme.status == ThemeStatus.PUBLISHED,
                    )
                )

            return base_stmt.where(
                or_(
                    # Platform themes (published)
                    and_(
                        Theme.theme_type == ThemeType.PLATFORM,
                        Theme.status == ThemeStatus.PUBLISHED,
                    ),
                    # Own vendor themes (all states)
                    Theme.vendor_id == vendor_id,
                    # Campaign themes (active)
                    and_(
                        Theme.theme_type == ThemeType.CAMPAIGN,
                        Theme.status == ThemeStatus.PUBLISHED,
                        Theme.campaign_start_date.is_not(None),
                        Theme.campaign_end_date.is_not(None),
                        Theme.campaign_start_date <= now,
                        Theme.campaign_end_date >= now,
                    ),
                )
            )

        else:  # NORMAL_USER
            # Normal users see:
            # 1. Published platform themes
            # 2. Active campaign themes

            return base_stmt.where(
                or_(
                    # Platform themes (published)
                    and_(
                        Theme.theme_type == ThemeType.PLATFORM,
                        Theme.status == ThemeStatus.PUBLISHED,
                        Theme.visibility == ThemeVisibility.PUBLIC,
                    ),
                    # Campaign themes (active)
                    and_(
                        Theme.theme_type == ThemeType.CAMPAIGN,
                        Theme.status == ThemeStatus.PUBLISHED,
                        Theme.campaign_start_date.is_not(None),
                        Theme.campaign_end_date.is_not(None),
                        Theme.campaign_start_date <= now,
                        Theme.campaign_end_date >= now,
                    ),
                )
            )

    @staticmethod
    def can_view_theme(theme: Theme, user: Optional[User]) -> bool:
        """
        Check if user can view a specific theme.
        Guest users (user=None) can view published public themes.
        
        Super Admin Bypass:
        - Super admins can view ANY theme (unrestricted access)
        """
        if user is None:
            if theme.status != ThemeStatus.PUBLISHED:
                return False
            if theme.theme_type == ThemeType.PLATFORM:
                return theme.visibility == ThemeVisibility.PUBLIC
            if theme.theme_type == ThemeType.CAMPAIGN:
                now = datetime.utcnow()
                if theme.campaign_start_date is None or theme.campaign_end_date is None:
                    return False
                return theme.campaign_start_date <= now <= theme.campaign_end_date
            return False

        # PRIORITY 1: Super admin bypass - can view ANY theme
        if user.is_superuser or user.user_type == UserType.SUPER_ADMIN:
            return True

        # PRIORITY 2: Regular admins can view everything
        if user.user_type in _ADMIN_TYPES:
            return True

        # Check publication status for non-admins
        if theme.status != ThemeStatus.PUBLISHED:
            # Only creator and admins can view unpublished themes
            if (
                user.user_type == UserType.VENDOR_ADMIN
                or user.user_type == UserType.VENDOR_EMPLOYEE
            ):
                vendor_id = user.profile.vendor_id if user.profile else None
                return theme.vendor_id == vendor_id
            return False

        # Platform themes
        if theme.theme_type == ThemeType.PLATFORM:
            return theme.visibility == ThemeVisibility.PUBLIC

        # Vendor themes
        if theme.theme_type == ThemeType.VENDOR:
            if (
                user.user_type == UserType.VENDOR_ADMIN
                or user.user_type == UserType.VENDOR_EMPLOYEE
            ):
                vendor_id = user.profile.vendor_id if user.profile else None
                return theme.vendor_id == vendor_id
            return False

        # Campaign themes
        if theme.theme_type == ThemeType.CAMPAIGN:
            now = datetime.utcnow()
            if theme.campaign_start_date is None or theme.campaign_end_date is None:
                return False
            return theme.campaign_start_date <= now <= theme.campaign_end_date

        return False

    @staticmethod
    def can_edit_theme(theme: Theme, user: User) -> bool:
        """
        Check if user can edit a specific theme.

        Args:
            theme: Theme to check
            user: Current user

        Returns:
            True if user can edit theme, False otherwise
            
        Super Admin Bypass:
        - Super admins can edit ANY theme (unrestricted access)
        """
        # PRIORITY 1: Super admin bypass - can edit ANY theme
        if user.is_superuser or user.user_type == UserType.SUPER_ADMIN:
            return True

        # PRIORITY 2: Regular admins can edit everything
        if user.user_type in _ADMIN_TYPES:
            return True

        # Vendor admins can edit their own vendor themes
        if user.user_type == UserType.VENDOR_ADMIN:
            vendor_id = user.profile.vendor_id if user.profile else None
            return theme.theme_type == ThemeType.VENDOR and theme.vendor_id == vendor_id

        # Vendor employees cannot edit themes
        return False

    @staticmethod
    def can_publish_theme(theme: Theme, user: User) -> bool:
        """
        Check if user can publish a specific theme.

        Args:
            theme: Theme to check
            user: Current user

        Returns:
            True if user can publish theme, False otherwise
            
        Super Admin Bypass:
        - Super admins can publish ANY theme (unrestricted access)
        """
        # PRIORITY 1: Super admin bypass - can publish ANY theme
        if user.is_superuser or user.user_type == UserType.SUPER_ADMIN:
            return True

        # PRIORITY 2: Only admins can publish platform and campaign themes
        if theme.theme_type in [ThemeType.PLATFORM, ThemeType.CAMPAIGN]:
            return user.user_type in _ADMIN_TYPES

        # Vendor admins can publish their own vendor themes
        if theme.theme_type == ThemeType.VENDOR:
            if user.user_type in _ADMIN_TYPES:
                return True
            if user.user_type == UserType.VENDOR_ADMIN:
                vendor_id = user.profile.vendor_id if user.profile else None
                return theme.vendor_id == vendor_id

        return False

    @staticmethod
    def can_delete_theme(theme: Theme, user: User) -> bool:
        """
        Check if user can delete (archive) a specific theme.

        Note: Deletion is actually archiving (soft delete).

        Args:
            theme: Theme to check
            user: Current user

        Returns:
            True if user can delete theme, False otherwise
            
        Super Admin Bypass:
        - Super admins can delete ANY theme (unrestricted access)
        """
        # PRIORITY 1: Super admin bypass - can delete ANY theme
        if user.is_superuser or user.user_type == UserType.SUPER_ADMIN:
            return True

        # PRIORITY 2: Only admins can delete platform and campaign themes
        if theme.theme_type in [ThemeType.PLATFORM, ThemeType.CAMPAIGN]:
            return user.user_type in _ADMIN_TYPES

        # Vendor admins can delete their own vendor themes
        if theme.theme_type == ThemeType.VENDOR:
            if user.user_type in _ADMIN_TYPES:
                return True
            if user.user_type == UserType.VENDOR_ADMIN:
                vendor_id = user.profile.vendor_id if user.profile else None
                return theme.vendor_id == vendor_id

        return False
