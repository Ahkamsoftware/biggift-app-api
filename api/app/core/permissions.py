"""
Permission constants for the BigWish platform.

Permission Naming Convention: MODULE:ACTION
- MODULE: Business domain (PRODUCT, ORDER, USER, etc.)
- ACTION: Operation (CREATE, READ, UPDATE, DELETE, etc.)

Permissions are atomic and composable.
"""

# ============================================================================
# Permission Modules
# ============================================================================

MODULE_PRODUCT = "PRODUCT"
MODULE_ORDER = "ORDER"
MODULE_USER = "USER"
MODULE_VENDOR = "VENDOR"
MODULE_CONTENT = "CONTENT"
MODULE_ANALYTICS = "ANALYTICS"
MODULE_GIFT = "GIFT"
MODULE_INVENTORY = "INVENTORY"
MODULE_PAYMENT = "PAYMENT"
MODULE_SHIPPING = "SHIPPING"
MODULE_ROLE = "ROLE"
MODULE_PERMISSION = "PERMISSION"
MODULE_AUDIT = "AUDIT"
MODULE_LEAD = "LEAD"
MODULE_THEME = "THEME"
MODULE_DASHBOARD = "DASHBOARD"
MODULE_CATALOGUE = "CATALOGUE"
MODULE_CASESTUDY = "CASESTUDY"
MODULE_BANNER = "BANNER"
MODULE_HERO = "HERO"
MODULE_BLOG = "BLOG"

# ============================================================================
# Dashboard Permissions
# ============================================================================

DASHBOARD_VIEW_METRICS = f"{MODULE_DASHBOARD}:VIEW_METRICS"
DASHBOARD_VIEW_TASKS = f"{MODULE_DASHBOARD}:VIEW_TASKS"
DASHBOARD_VIEW_ACTIVITIES = f"{MODULE_DASHBOARD}:VIEW_ACTIVITIES"
DASHBOARD_VIEW_PRODUCTS = f"{MODULE_DASHBOARD}:VIEW_PRODUCTS"

# ============================================================================
# Common Actions
# ============================================================================

ACTION_CREATE = "CREATE"
ACTION_READ = "READ"
ACTION_UPDATE = "UPDATE"
ACTION_DELETE = "DELETE"
ACTION_APPROVE = "APPROVE"
ACTION_REJECT = "REJECT"
ACTION_PUBLISH = "PUBLISH"
ACTION_ARCHIVE = "ARCHIVE"
ACTION_EXPORT = "EXPORT"
ACTION_IMPORT = "IMPORT"

# ============================================================================
# Product Permissions
# ============================================================================

PRODUCT_CREATE = f"{MODULE_PRODUCT}:{ACTION_CREATE}"
PRODUCT_READ = f"{MODULE_PRODUCT}:{ACTION_READ}"
PRODUCT_UPDATE = f"{MODULE_PRODUCT}:{ACTION_UPDATE}"
PRODUCT_DELETE = f"{MODULE_PRODUCT}:{ACTION_DELETE}"
PRODUCT_APPROVE = f"{MODULE_PRODUCT}:{ACTION_APPROVE}"
PRODUCT_PUBLISH = f"{MODULE_PRODUCT}:{ACTION_PUBLISH}"
PRODUCT_ARCHIVE = f"{MODULE_PRODUCT}:{ACTION_ARCHIVE}"

# ============================================================================
# Theme Permissions
# ============================================================================

THEME_CREATE = f"{MODULE_THEME}:{ACTION_CREATE}"
THEME_READ = f"{MODULE_THEME}:{ACTION_READ}"
THEME_UPDATE = f"{MODULE_THEME}:{ACTION_UPDATE}"
THEME_DELETE = f"{MODULE_THEME}:{ACTION_DELETE}"
THEME_PUBLISH = f"{MODULE_THEME}:{ACTION_PUBLISH}"
THEME_ARCHIVE = f"{MODULE_THEME}:{ACTION_ARCHIVE}"
THEME_UPLOAD_MEDIA = f"{MODULE_THEME}:UPLOAD_MEDIA"

# ============================================================================
# Order Permissions
# ============================================================================

ORDER_CREATE = f"{MODULE_ORDER}:{ACTION_CREATE}"
ORDER_READ = f"{MODULE_ORDER}:{ACTION_READ}"
ORDER_UPDATE = f"{MODULE_ORDER}:UPDATE_STATUS"
ORDER_CANCEL = f"{MODULE_ORDER}:CANCEL"
ORDER_REFUND = f"{MODULE_ORDER}:REFUND"
ORDER_SHIP = f"{MODULE_ORDER}:SHIP"
ORDER_MANAGE = f"{MODULE_ORDER}:MANAGE"
ORDER_VIEW_ALL = f"{MODULE_ORDER}:VIEW_ALL"

# ============================================================================
# User Permissions
# ============================================================================

USER_CREATE = f"{MODULE_USER}:{ACTION_CREATE}"
USER_READ = f"{MODULE_USER}:{ACTION_READ}"
USER_UPDATE = f"{MODULE_USER}:{ACTION_UPDATE}"
USER_DELETE = f"{MODULE_USER}:{ACTION_DELETE}"
USER_INVITE = f"{MODULE_USER}:INVITE"
USER_ASSIGN_ROLE = f"{MODULE_USER}:ASSIGN_ROLE"
USER_REMOVE_ROLE = f"{MODULE_USER}:REMOVE_ROLE"
USER_IMPERSONATE = f"{MODULE_USER}:IMPERSONATE"

# Employee Permissions
EMPLOYEE_MANAGE = "EMPLOYEE_MANAGE"
EMPLOYEE_VIEW = "EMPLOYEE_VIEW"

# ============================================================================
# Vendor Permissions
# ============================================================================

VENDOR_CREATE = f"{MODULE_VENDOR}:{ACTION_CREATE}"
VENDOR_READ = f"{MODULE_VENDOR}:{ACTION_READ}"
VENDOR_UPDATE = f"{MODULE_VENDOR}:{ACTION_UPDATE}"
VENDOR_APPROVE = f"{MODULE_VENDOR}:{ACTION_APPROVE}"
VENDOR_SUSPEND = f"{MODULE_VENDOR}:SUSPEND"

# Product requests raised by clients (reviewed by platform admins)
MODULE_PRODUCT_REQUEST = "PRODUCT_REQUEST"
PRODUCT_REQUEST_READ = f"{MODULE_PRODUCT_REQUEST}:{ACTION_READ}"
PRODUCT_REQUEST_UPDATE = f"{MODULE_PRODUCT_REQUEST}:{ACTION_UPDATE}"

# ============================================================================
# Content Permissions
# ============================================================================

CONTENT_CREATE = f"{MODULE_CONTENT}:{ACTION_CREATE}"
CONTENT_READ = f"{MODULE_CONTENT}:{ACTION_READ}"
CONTENT_UPDATE = f"{MODULE_CONTENT}:{ACTION_UPDATE}"
CONTENT_DELETE = f"{MODULE_CONTENT}:{ACTION_DELETE}"
CONTENT_PUBLISH = f"{MODULE_CONTENT}:{ACTION_PUBLISH}"
CONTENT_REJECT = f"{MODULE_CONTENT}:{ACTION_REJECT}"

# ============================================================================
# Analytics Permissions
# ============================================================================

ANALYTICS_READ = f"{MODULE_ANALYTICS}:{ACTION_READ}"
ANALYTICS_EXPORT = f"{MODULE_ANALYTICS}:{ACTION_EXPORT}"
METRICS_VIEW = "METRICS:VIEW"  # As requested by user
REPORT_GENERATE = "REPORT:GENERATE"

# ============================================================================
# Gift Permissions
# ============================================================================

GIFT_CREATE = f"{MODULE_GIFT}:{ACTION_CREATE}"
GIFT_READ = f"{MODULE_GIFT}:{ACTION_READ}"
GIFT_UPDATE = f"{MODULE_GIFT}:{ACTION_UPDATE}"
GIFT_DELETE = f"{MODULE_GIFT}:{ACTION_DELETE}"

# ============================================================================
# Inventory Permissions
# ============================================================================

INVENTORY_READ = f"{MODULE_INVENTORY}:{ACTION_READ}"
INVENTORY_UPDATE = f"{MODULE_INVENTORY}:{ACTION_UPDATE}"
INVENTORY_IMPORT = f"{MODULE_INVENTORY}:{ACTION_IMPORT}"
INVENTORY_EXPORT = f"{MODULE_INVENTORY}:{ACTION_EXPORT}"

# ============================================================================
# Payment Permissions
# ============================================================================

PAYMENT_READ = f"{MODULE_PAYMENT}:{ACTION_READ}"
PAYMENT_PROCESS = f"{MODULE_PAYMENT}:PROCESS"
PAYMENT_REFUND = f"{MODULE_PAYMENT}:REFUND"

# ============================================================================
# Shipping Permissions
# ============================================================================

SHIPPING_READ = f"{MODULE_SHIPPING}:{ACTION_READ}"
SHIPPING_UPDATE = f"{MODULE_SHIPPING}:{ACTION_UPDATE}"
SHIPPING_TRACK = f"{MODULE_SHIPPING}:TRACK"

# ============================================================================
# Role Permissions
# ============================================================================

ROLE_CREATE = f"{MODULE_ROLE}:{ACTION_CREATE}"
ROLE_READ = f"{MODULE_ROLE}:{ACTION_READ}"
ROLE_UPDATE = f"{MODULE_ROLE}:{ACTION_UPDATE}"
ROLE_DELETE = f"{MODULE_ROLE}:{ACTION_DELETE}"
ROLE_GRANT_PERMISSION = f"{MODULE_ROLE}:GRANT_PERMISSION"
ROLE_REVOKE_PERMISSION = f"{MODULE_ROLE}:REVOKE_PERMISSION"

# ============================================================================
# Permission Permissions
# ============================================================================

PERMISSION_CREATE = f"{MODULE_PERMISSION}:{ACTION_CREATE}"
PERMISSION_READ = f"{MODULE_PERMISSION}:{ACTION_READ}"
PERMISSION_UPDATE = f"{MODULE_PERMISSION}:{ACTION_UPDATE}"

# ============================================================================
# ============================================================================
# Audit Permissions
# ============================================================================

AUDIT_READ = f"{MODULE_AUDIT}:{ACTION_READ}"

# ============================================================================
# Lead Permissions
# ============================================================================

LEAD_READ = f"{MODULE_LEAD}:{ACTION_READ}"
LEAD_UPDATE = f"{MODULE_LEAD}:{ACTION_UPDATE}"
LEAD_ASSIGN = f"{MODULE_LEAD}:ASSIGN"
LEAD_EXPORT = f"{MODULE_LEAD}:{ACTION_EXPORT}"
LEAD_CONVERT = f"{MODULE_LEAD}:CONVERT"
LEAD_DELETE = f"{MODULE_LEAD}:{ACTION_DELETE}"

# ============================================================================
# Newsletter Permissions
# ============================================================================

MODULE_NEWSLETTER = "NEWSLETTER"
NEWSLETTER_READ = f"{MODULE_NEWSLETTER}:{ACTION_READ}"
NEWSLETTER_MANAGE = f"{MODULE_NEWSLETTER}:MANAGE"

# ============================================================================
# ============================================================================
# Profile Permissions
# ============================================================================

MODULE_PROFILE = "PROFILE"

PROFILE_READ = f"{MODULE_PROFILE}:{ACTION_READ}"
PROFILE_UPDATE = f"{MODULE_PROFILE}:{ACTION_UPDATE}"
PROFILE_ADMIN = f"{MODULE_PROFILE}:ADMIN"


# ============================================================================
# Catalogue Permissions
# ============================================================================

CATALOGUE_CREATE = f"{MODULE_CATALOGUE}:{ACTION_CREATE}"
CATALOGUE_READ = f"{MODULE_CATALOGUE}:{ACTION_READ}"
CATALOGUE_UPDATE = f"{MODULE_CATALOGUE}:{ACTION_UPDATE}"
CATALOGUE_DELETE = f"{MODULE_CATALOGUE}:{ACTION_DELETE}"
CATALOGUE_PUBLISH = f"{MODULE_CATALOGUE}:{ACTION_PUBLISH}"


# ============================================================================
# Case Study Permissions
# ============================================================================

CASESTUDY_CREATE = f"{MODULE_CASESTUDY}:{ACTION_CREATE}"
CASESTUDY_READ = f"{MODULE_CASESTUDY}:{ACTION_READ}"
CASESTUDY_UPDATE = f"{MODULE_CASESTUDY}:{ACTION_UPDATE}"
CASESTUDY_DELETE = f"{MODULE_CASESTUDY}:{ACTION_DELETE}"
CASESTUDY_PUBLISH = f"{MODULE_CASESTUDY}:{ACTION_PUBLISH}"
CASESTUDY_VIEW_ADMIN = f"{MODULE_CASESTUDY}:VIEW_ADMIN"


# ============================================================================
# Banner Permissions
# ============================================================================

BANNER_CREATE = f"{MODULE_BANNER}:{ACTION_CREATE}"
BANNER_READ = f"{MODULE_BANNER}:{ACTION_READ}"
BANNER_UPDATE = f"{MODULE_BANNER}:{ACTION_UPDATE}"
BANNER_DELETE = f"{MODULE_BANNER}:{ACTION_DELETE}"
BANNER_PUBLISH = f"{MODULE_BANNER}:{ACTION_PUBLISH}"
BANNER_VIEW_ADMIN = f"{MODULE_BANNER}:VIEW_ADMIN"

# Home page hero section
HERO_READ = f"{MODULE_HERO}:{ACTION_READ}"
HERO_UPDATE = f"{MODULE_HERO}:{ACTION_UPDATE}"
HERO_PUBLISH = f"{MODULE_HERO}:{ACTION_PUBLISH}"


# ============================================================================
# Blog Permissions
# ============================================================================

BLOG_CREATE = f"{MODULE_BLOG}:{ACTION_CREATE}"
BLOG_READ = f"{MODULE_BLOG}:{ACTION_READ}"
BLOG_UPDATE = f"{MODULE_BLOG}:{ACTION_UPDATE}"
BLOG_DELETE = f"{MODULE_BLOG}:{ACTION_DELETE}"
BLOG_PUBLISH = f"{MODULE_BLOG}:{ACTION_PUBLISH}"
BLOG_VIEW_ADMIN = f"{MODULE_BLOG}:VIEW_ADMIN"


# ============================================================================
# Utility Functions
# ============================================================================


def make_permission_code(module: str, action: str) -> str:
    """
    Generate a permission code from module and action.

    Args:
        module: Permission module (e.g., "PRODUCT")
        action: Permission action (e.g., "CREATE")

    Returns:
        Permission code (e.g., "PRODUCT:CREATE")
    """
    return f"{module.upper()}:{action.upper()}"


def parse_permission_code(permission_code: str) -> tuple[str, str]:
    """
    Parse a permission code into module and action.

    Args:
        permission_code: Permission code (e.g., "PRODUCT:CREATE")

    Returns:
        Tuple of (module, action)

    Raises:
        ValueError: If permission code is invalid
    """
    parts = permission_code.split(":")
    if len(parts) != 2:
        raise ValueError(f"Invalid permission code: {permission_code}")

    return parts[0], parts[1]


def get_all_permissions() -> list[str]:
    """
    Get all defined permission codes.

    Returns:
        List of all permission codes
    """
    return [
        # Product
        PRODUCT_CREATE,
        PRODUCT_READ,
        PRODUCT_UPDATE,
        PRODUCT_DELETE,
        PRODUCT_APPROVE,
        PRODUCT_PUBLISH,
        PRODUCT_ARCHIVE,
        # Theme
        THEME_CREATE,
        THEME_READ,
        THEME_UPDATE,
        THEME_DELETE,
        THEME_PUBLISH,
        THEME_ARCHIVE,
        THEME_UPLOAD_MEDIA,
        # Order
        ORDER_CREATE,
        ORDER_READ,
        ORDER_UPDATE,
        ORDER_CANCEL,
        ORDER_REFUND,
        ORDER_SHIP,
        ORDER_MANAGE,
        ORDER_VIEW_ALL,
        # User
        USER_CREATE,
        USER_READ,
        USER_UPDATE,
        USER_DELETE,
        USER_INVITE,
        USER_ASSIGN_ROLE,
        USER_REMOVE_ROLE,
        USER_IMPERSONATE,
        # Employee
        EMPLOYEE_MANAGE,
        EMPLOYEE_VIEW,
        # Vendor
        VENDOR_CREATE,
        VENDOR_READ,
        VENDOR_UPDATE,
        VENDOR_APPROVE,
        VENDOR_SUSPEND,
        # Product requests
        PRODUCT_REQUEST_READ,
        PRODUCT_REQUEST_UPDATE,
        # Content
        CONTENT_CREATE,
        CONTENT_READ,
        CONTENT_UPDATE,
        CONTENT_DELETE,
        CONTENT_PUBLISH,
        CONTENT_REJECT,
        # Analytics
        ANALYTICS_READ,
        ANALYTICS_EXPORT,
        METRICS_VIEW,
        REPORT_GENERATE,
        # Gift
        GIFT_CREATE,
        GIFT_READ,
        GIFT_UPDATE,
        GIFT_DELETE,
        # Inventory
        INVENTORY_READ,
        INVENTORY_UPDATE,
        INVENTORY_IMPORT,
        INVENTORY_EXPORT,
        # Payment
        PAYMENT_READ,
        PAYMENT_PROCESS,
        PAYMENT_REFUND,
        # Shipping
        SHIPPING_READ,
        SHIPPING_UPDATE,
        SHIPPING_TRACK,
        # Role
        ROLE_CREATE,
        ROLE_READ,
        ROLE_UPDATE,
        ROLE_DELETE,
        ROLE_GRANT_PERMISSION,
        ROLE_REVOKE_PERMISSION,
        # Permission
        PERMISSION_CREATE,
        PERMISSION_READ,
        PERMISSION_UPDATE,
        # Audit
        AUDIT_READ,
        # Lead
        LEAD_READ,
        LEAD_UPDATE,
        LEAD_ASSIGN,
        LEAD_EXPORT,
        LEAD_CONVERT,
        LEAD_DELETE,
        # Newsletter
        NEWSLETTER_READ,
        NEWSLETTER_MANAGE,
        # Profile
        PROFILE_READ,
        PROFILE_UPDATE,
        PROFILE_ADMIN,
        # Dashboard
        DASHBOARD_VIEW_METRICS,
        DASHBOARD_VIEW_TASKS,
        DASHBOARD_VIEW_ACTIVITIES,
        DASHBOARD_VIEW_PRODUCTS,
        # Catalogue
        CATALOGUE_CREATE,
        CATALOGUE_READ,
        CATALOGUE_UPDATE,
        CATALOGUE_DELETE,
        CATALOGUE_PUBLISH,
        # Case Study
        CASESTUDY_CREATE,
        CASESTUDY_READ,
        CASESTUDY_UPDATE,
        CASESTUDY_DELETE,
        CASESTUDY_PUBLISH,
        CASESTUDY_VIEW_ADMIN,
        # Banner
        BANNER_CREATE,
        BANNER_READ,
        BANNER_UPDATE,
        BANNER_DELETE,
        BANNER_PUBLISH,
        BANNER_VIEW_ADMIN,
        # Home hero section
        HERO_READ,
        HERO_UPDATE,
        HERO_PUBLISH,
        # Blog
        BLOG_CREATE,
        BLOG_READ,
        BLOG_UPDATE,
        BLOG_DELETE,
        BLOG_PUBLISH,
        BLOG_VIEW_ADMIN,
    ]
