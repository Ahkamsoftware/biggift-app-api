"""
Banner Enums

Enumerations for banner management, scheduling, and targeting.
"""

from enum import Enum


class BannerStatus(str, Enum):
    """Banner lifecycle status"""

    DRAFT = "draft"          # Initial state, step < 3
    COMPLETED = "completed"  # Step 3 reached, but not active
    ACTIVE = "active"        # Step 3 reached and is_active = True


class TargetPage(str, Enum):
    """Allowed target pages for banners"""

    HOME = "home"
    PRODUCT = "product"
    CATEGORY = "category"
    OFFERS = "offers"
    SEARCH = "search"
    ALL = "all"
