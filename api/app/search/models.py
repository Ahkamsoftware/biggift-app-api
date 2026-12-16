"""
Search Domain Models and Enums

Defines searchable entities, tenant scoping rules, and domain configurations.
"""

from enum import Enum
from typing import List, Optional
from dataclasses import dataclass


class SearchableEntity(str, Enum):
    """Searchable domains in BigWish"""

    PRODUCTS = "products"
    THEMES = "themes"
    ORDERS = "orders"
    CMS_CONTENT = "cms_content"
    USERS = "users"


class TenantScope(str, Enum):
    """
    Tenant scoping rules for search queries.

    - SINGLE: Single tenant only (e.g., orders for one company)
    - MULTI: Multiple tenants (e.g., vendor products + global catalog)
    - GLOBAL: No tenant filtering (e.g., public CMS content)
    - OWNER_ONLY: Only owner can search (e.g., wallet transactions)
    """

    SINGLE = "single"
    MULTI = "multi"
    GLOBAL = "global"
    OWNER_ONLY = "owner_only"


@dataclass(frozen=True)
class SearchDomainConfig:
    """
    Configuration for a searchable domain.

    Declares tenant scope, filterable fields, and searchable fields.
    """

    domain: SearchableEntity
    tenant_scope: TenantScope
    tenant_field: Optional[str]  # Field name containing tenant_id (e.g., "vendor_id")
    filterable_fields: List[str]  # Fields that can be filtered
    sortable_fields: List[str]  # Fields that can be sorted
    searchable_fields: List[str]  # Fields for full-text search
    default_sort: str  # Default sort field
    default_sort_direction: str = "desc"  # Default sort direction


# Domain configurations registry
DOMAIN_CONFIGS = {
    SearchableEntity.PRODUCTS: SearchDomainConfig(
        domain=SearchableEntity.PRODUCTS,
        tenant_scope=TenantScope.MULTI,
        tenant_field=None,  # products are a shared catalogue; client links live in vendor_curations
        filterable_fields=[
            "subcategory_id",
            "vendor_id",
            "status",
            "visibility",
            "base_price",
            "is_customizable",
        ],
        sortable_fields=["name", "base_price", "created_at"],
        searchable_fields=["name", "description"],
        default_sort="created_at",
    ),
    SearchableEntity.THEMES: SearchDomainConfig(
        domain=SearchableEntity.THEMES,
        tenant_scope=TenantScope.MULTI,
        tenant_field="vendor_id",
        filterable_fields=[
            "theme_type",
            "status",
            "visibility",
            "vendor_id",
            "is_featured",
            "campaign_start_date",
            "campaign_end_date",
        ],
        sortable_fields=["title", "created_at", "display_order"],
        searchable_fields=["title", "description"],
        default_sort="created_at",
    ),
    SearchableEntity.ORDERS: SearchDomainConfig(
        domain=SearchableEntity.ORDERS,
        tenant_scope=TenantScope.SINGLE,
        tenant_field="vendor_id",
        filterable_fields=[
            "status",
            "payment_status",
            "delivery_status",
            "created_at",
            "total_amount",
            "order_number",
        ],
        sortable_fields=["created_at", "total_amount"],
        searchable_fields=[],  # No full-text search on orders
        default_sort="created_at",
    ),
    SearchableEntity.CMS_CONTENT: SearchDomainConfig(
        domain=SearchableEntity.CMS_CONTENT,
        tenant_scope=TenantScope.GLOBAL,
        tenant_field=None,
        filterable_fields=[
            "content_type",
            "status",
            "visibility",
            "published_at",
        ],
        sortable_fields=["title", "published_at", "created_at"],
        searchable_fields=["title", "content"],
        default_sort="published_at",
    ),
    SearchableEntity.USERS: SearchDomainConfig(
        domain=SearchableEntity.USERS,
        tenant_scope=TenantScope.SINGLE,
        tenant_field="vendor_id",  # For employee profiles
        filterable_fields=[
            "user_type",
            "is_active",
            "created_at",
        ],
        sortable_fields=["email", "created_at"],
        searchable_fields=["email", "first_name", "last_name"],
        default_sort="created_at",
    ),
}


def get_domain_config(domain: SearchableEntity) -> SearchDomainConfig:
    """Get configuration for a searchable domain"""
    return DOMAIN_CONFIGS[domain]
