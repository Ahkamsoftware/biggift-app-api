"""
Blog Enums

Enumerations for blog status, targeting, and platform-wide classification.
"""

from enum import Enum


class BlogStatus(str, Enum):
    """Blog lifecycle status"""

    DRAFT = "draft"
    PUBLISHED = "published"


class BlogTargetPage(str, Enum):
    """Target landing pages for blog context/targeting"""

    HOME = "home"
    CATEGORY = "category"
    PRODUCT = "product"
    LANDING = "landing"
