"""
Enterprise-Grade OpenAPI Documentation Configuration

This module provides comprehensive OpenAPI/Swagger documentation metadata
to produce a clean, well-organized Swagger UI.
"""

from typing import List, Dict, Any

OPENAPI_METADATA = {
    "title": "BigGift API",
    "description": "",
    "version": "1.0.0",
}

# TARGET SWAGGER STRUCTURE (MANDATORY ORDER)
OPENAPI_TAGS: List[Dict[str, Any]] = [
    # 1. SYSTEM
    # 2. AUTH
    {
        "name": "Super Admin Auth",
        "description": "Platform administration authentication.",
    },
    {
        "name": "Vendor Admin Auth",
        "description": "Vendor store administrator authentication.",
    },
    {
        "name": "Vendor Employee Auth",
        "description": "Vendor staff member authentication.",
    },
    {
        "name": "Customer Auth",
        "description": "Customer account and session management.",
    },
    {
        "name": "Dashboard",
        "description": "Unified dashboard for real-time metrics and dynamic widgets.",
    },
    {
        "name": "ADMIN - PRODUCT CATEGORIES",
        "description": "Admin endpoints for managing product categories and subcategories.",
    },
    {
        "name": "ADMIN - PRODUCT OPTIONS",
        "description": "Dynamic product option catalog management (Size, Color, etc.).",
    },
    {
        "name": "ADMIN - PRODUCTS (MULTI-STEP)",
        "description": "Advanced multi-step product creation.",
    },
    # 3. ADMIN (CORE)
    {
        "name": "ADMIN - USERS",
        "description": "Platform-wide user and account management.",
    },
    {
        "name": "ADMIN - RBAC",
        "description": "Role-Based Access Control and permissions.",
    },
    {
        "name": "ADMIN - VENDORS",
        "description": "Vendor tenant management and onboarding.",
    },
    {
        "name": "PUBLIC - ENQUIRIES",
        "description": "Public enquiry submission.",
    },
    {
        "name": "ADMIN - ENQUIRIES",
        "description": "Admin-facing enquiry management.",
    },
    {
        "name": "ADMIN - SETTINGS",
        "description": "Global platform configurations.",
    },
    {
        "name": "ADMIN - ANALYTICS",
        "description": "Platform-wide business intelligence.",
    },
    {
        "name": "ADMIN - EXPORTS",
        "description": "Data export operations.",
    },
    {
        "name": "ADMIN - BULK IMPORTS",
        "description": "Bulk data upload and processing.",
    },
    # 4. ADMIN (CONTENT & CMS)
    {
        "name": "ADMIN - CONTENT",
        "description": "Management of banners and CMS content.",
    },
    {
        "name": "ADMIN - CMS MEDIA",
        "description": "Media library and asset management.",
    },
    {
        "name": "ADMIN - CMS LEADS & ENQUIRIES",
        "description": "Lead and enquiry management.",
    },
    # 5. ADMIN (COMMERCE & OPERATIONS)
    {
        "name": "ADMIN - PRODUCTS",
        "description": "Global product oversight and catalog management.",
    },
    {
        "name": "ADMIN - ORDERS",
        "description": "Order monitoring and fulfillment oversight.",
    },
    {
        "name": "ADMIN - DISPUTES & RETURNS",
        "description": "Order dispute and return management.",
    },
    # 6. ADMIN (THEMES)
    {
        "name": "ADMIN - THEMES",
        "description": "Visual theme management and customization.",
    },
    # 7. VENDOR (SELF-SERVICE)
    {
        "name": "VENDOR - REQUESTS",
        "description": "Vendor product addition requests.",
    },
    {
        "name": "VENDOR - ORDERS",
        "description": "Vendor-scoped order management.",
    },
    {
        "name": "VENDOR - CATALOG",
        "description": "Vendor-specific catalog browsing.",
    },
    # 8. CUSTOMER (PROFILE & ACCOUNT)
    {
        "name": "CUSTOMER - PROFILE",
        "description": "Customer personal profile and address management.",
    },
    # 9. CUSTOMER (COMMERCE)
    {
        "name": "CUSTOMER - CART",
        "description": "Shopping cart management.",
    },
    {
        "name": "CUSTOMER - CHECKOUT",
        "description": "Order checkout and payment flow.",
    },
    {
        "name": "CUSTOMER - ORDERS",
        "description": "Customer order history and tracking.",
    },
    # 10. CUSTOMER (ENGAGEMENT)
    {
        "name": "CUSTOMER - WISHLIST",
        "description": "Favorites and wishlist management.",
    },
    {
        "name": "CUSTOMER - NOTIFICATIONS",
        "description": "User notifications and messages.",
    },
    {
        "name": "CUSTOMER - WALLET",
        "description": "Points balance and wallet management.",
    },
    # 11. PUBLIC (CATALOG & CONTENT)
    {
        "name": "PUBLIC - PRODUCTS",
        "description": "Public product browsing.",
    },
    {
        "name": "PUBLIC - CONTENT",
        "description": "Public banners and newsletters.",
    },
    # 12. SYSTEM
    {
        "name": "SYSTEM - HEALTH",
        "description": "Platform health and status monitoring.",
    },
    {
        "name": "SYSTEM - SEARCH",
        "description": "Unified platform-wide search engine.",
    },
    {
        "name": "SYSTEM - TASKS",
        "description": "Background task monitoring and management.",
    },
]


def customize_openapi_schema(openapi_schema: Dict[str, Any]) -> Dict[str, Any]:
    """
    Enhance the auto-generated OpenAPI schema with additional metadata.
    """

    return openapi_schema
