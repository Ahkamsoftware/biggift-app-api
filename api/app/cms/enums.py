"""
CMS Domain Enums
"""

from enum import Enum


class ContentStatus(str, Enum):
    """Content lifecycle states"""

    DRAFT = "DRAFT"
    REVIEW = "REVIEW"
    PUBLISHED = "PUBLISHED"
    UNPUBLISHED = "UNPUBLISHED"
    ARCHIVED = "ARCHIVED"


class ContentType(str, Enum):
    """Content types supported by CMS"""

    BANNER = "BANNER"
    BLOG = "BLOG"
    CASE_STUDY = "CASE_STUDY"
    CATALOGUE = "CATALOGUE"
    STATIC_PAGE = "STATIC_PAGE"


class MediaStatus(str, Enum):
    """Media lifecycle states"""

    ACTIVE = "ACTIVE"
    UNUSED = "UNUSED"
    DEPRECATED = "DEPRECATED"
    DELETED = "DELETED"


class MediaType(str, Enum):
    """Media file types"""

    IMAGE = "IMAGE"
    PDF = "PDF"
    VIDEO = "VIDEO"


class LeadStatus(str, Enum):
    """Lead lifecycle states"""

    NEW = "NEW"
    CONTACTED = "CONTACTED"
    QUALIFIED = "QUALIFIED"
    CONVERTED = "CONVERTED"
    LOST = "LOST"


class LeadEnquiryStatus(str, Enum):
    """Enquiry lifecycle states"""

    NEW = "NEW"
    ASSIGNED = "ASSIGNED"
    IN_PROGRESS = "IN_PROGRESS"
    QUOTED = "QUOTED"
    CLOSED_WON = "CLOSED_WON"
    CLOSED_LOST = "CLOSED_LOST"


class LeadEnquiryType(str, Enum):
    """Types of enquiries"""

    BULK_ORDER = "BULK_ORDER"
    CUSTOM_GIFT = "CUSTOM_GIFT"
    PARTNERSHIP = "PARTNERSHIP"
    GENERAL = "GENERAL"
