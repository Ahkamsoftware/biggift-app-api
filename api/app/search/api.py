"""
Search API Endpoints

RESTful API for search functionality across all domains.
"""

import logging
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.core.dependencies import get_current_user
from app.core.tenant_context import get_tenant_context, TenantContext
from app.rbac.dependencies import require_permission
from app.users.models import User
from app.search.filter_schemas import (
    FilterRequest,
    FilterResponse,
    DomainFiltersResponse,
    AvailableFilter,
    FilterOperator,
    PaginationParams,
)
from app.search.models import SearchableEntity, get_domain_config
from app.search.product_search import ProductSearchService
from app.search.theme_search import ThemeSearchService
from app.search.order_search import OrderSearchService
from app.search.cms_search import CMSSearchService
from app.search.user_search import UserSearchService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/search", tags=["SYSTEM - SEARCH"])


@router.get("/universal", summary="Universal Search")
async def universal_search(
    q: str = Query(..., min_length=1),
    domains: Optional[List[SearchableEntity]] = Query(None),
    db: AsyncSession = Depends(get_session),
    tenant_context: Optional[TenantContext] = Depends(get_tenant_context),
):
    """Unified search across Products, Themes, and CMS Content."""
    filter_request = FilterRequest(
        search_query=q,
        pagination=PaginationParams(
            page=1, page_size=5
        ),  # Small subset for universal preview
    )

    results = {}

    # 1. Search Products
    if not domains or SearchableEntity.PRODUCTS in domains:
        product_service = ProductSearchService(db=db, tenant_context=tenant_context)
        products, product_meta = await product_service.search(filter_request)
        results["products"] = [
            {"id": p.id, "name": p.name, "sku": p.sku, "price": float(p.base_price)}
            for p in products
        ]
        results["product_count"] = product_meta.total_count

    # 2. Search Themes
    if not domains or SearchableEntity.THEMES in domains:
        theme_service = ThemeSearchService(db=db, tenant_context=tenant_context)
        themes, theme_meta = await theme_service.search(filter_request)
        results["themes"] = [
            {"id": t.id, "title": t.title, "slug": t.slug, "type": t.theme_type.value}
            for t in themes
        ]
        results["theme_count"] = theme_meta.total_count

    # 3. Search CMS
    if not domains or SearchableEntity.CMS_CONTENT in domains:
        cms_service = CMSSearchService(db=db, tenant_context=tenant_context)
        cms_content, cms_meta = await cms_service.search(filter_request)
        results["cms"] = [
            {"id": c.id, "title": c.title, "slug": c.slug, "type": c.content_type.value}
            for c in cms_content
        ]
        results["cms_count"] = cms_meta.total_count

    return {
        "results": results,
        "meta": {
            "query": q,
            "domains_searched": domains if domains else "all",
        },
    }


@router.post("/products", response_model=FilterResponse, summary="Search Products")
async def search_products(
    filter_request: FilterRequest,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
    tenant_context: Optional[TenantContext] = Depends(get_tenant_context),
):
    """Search products with vendor-aware filtering and full-text support."""
    service = ProductSearchService(
        db=db,
        tenant_context=tenant_context,
    )

    products, metadata = await service.search(filter_request)

    return FilterResponse(
        data=[
            {
                "id": p.id,
                "name": p.name,
                "sku": p.sku,
                "base_price": float(p.base_price),
                "status": p.status.value,
                "visibility": p.visibility.value,
                "vendor_id": p.vendor_id,
                "is_customizable": p.is_customizable,
                "created_at": p.created_at.isoformat(),
            }
            for p in products
        ],
        meta=metadata,
    )


@router.post("/themes", response_model=FilterResponse, summary="Search Themes")
async def search_themes(
    filter_request: FilterRequest,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
    tenant_context: Optional[TenantContext] = Depends(get_tenant_context),
):
    """Search themes with vendor-aware filtering and type/status support."""
    service = ThemeSearchService(
        db=db,
        tenant_context=tenant_context,
    )

    themes, metadata = await service.search(filter_request)

    return FilterResponse(
        data=[
            {
                "id": t.id,
                "title": t.title,
                "slug": t.slug,
                "theme_type": t.theme_type.value,
                "status": t.status.value,
                "visibility": t.visibility.value,
                "vendor_id": t.vendor_id,
                "is_featured": t.is_featured,
                "created_at": t.created_at.isoformat(),
            }
            for t in themes
        ],
        meta=metadata,
    )


@router.post("/orders", response_model=FilterResponse, summary="Search Orders")
async def search_orders(
    filter_request: FilterRequest,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
    tenant_context: Optional[TenantContext] = Depends(get_tenant_context),
):
    """Search orders with strict tenant scoping for employees, vendors, and admins."""
    service = OrderSearchService(
        db=db,
        user_id=current_user.id,
        tenant_context=tenant_context,
    )

    orders, metadata = await service.search(filter_request)

    return FilterResponse(
        data=[
            {
                "id": o.id,
                "order_number": o.order_number,
                "status": o.status,
                "payment_status": o.payment_status,
                "delivery_status": o.delivery_status,
                "total_amount": float(o.total_amount),
                "created_at": o.created_at.isoformat(),
                "user_id": o.user_id,
                "vendor_id": o.vendor_id,
            }
            for o in orders
        ],
        meta=metadata,
    )


@router.post("/cms", response_model=FilterResponse, summary="Search Cms")
async def search_cms(
    filter_request: FilterRequest,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
    tenant_context: Optional[TenantContext] = Depends(get_tenant_context),
):
    """Search CMS content with public and admin-scoped visibility."""
    service = CMSSearchService(
        db=db,
        tenant_context=tenant_context,
    )

    content, metadata = await service.search(filter_request)

    return FilterResponse(
        data=[
            {
                "id": c.id,
                "title": c.title,
                "slug": c.slug,
                "content_type": c.content_type,
                "status": c.status,
                "published_at": c.published_at.isoformat() if c.published_at else None,
                "created_at": c.created_at.isoformat(),
            }
            for c in content
        ],
        meta=metadata,
    )


@router.post("/users", response_model=FilterResponse, summary="Search Users")
@require_permission("user.view")
async def search_users(
    filter_request: FilterRequest,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
    tenant_context: Optional[TenantContext] = Depends(get_tenant_context),
):
    """Search users and employees with tenant-aware filtering (Admin only)."""
    service = UserSearchService(
        db=db,
        tenant_context=tenant_context,
    )

    users, metadata = await service.search(filter_request)

    return FilterResponse(
        data=[
            {
                "id": u.id,
                "email": u.email,
                "first_name": u.first_name,
                "last_name": u.last_name,
                "user_type": u.user_type,
                "is_active": u.is_active,
                "created_at": u.created_at.isoformat(),
            }
            for u in users
        ],
        meta=metadata,
    )


@router.get("/{domain}/filters", response_model=DomainFiltersResponse, summary="Get Domain Filters")
async def get_domain_filters(
    domain: SearchableEntity,
    current_user: User = Depends(get_current_user),
):
    """
    Get available filters for a domain.

    Returns filterable fields, sortable fields, and searchable fields.
    """
    config = get_domain_config(domain)

    # Build available filters
    filterable_fields = []
    for field in config.filterable_fields:
        # Determine supported operators based on field name
        # (In production, this would be more sophisticated)
        if field.endswith("_id") or field == "status":
            operators = [FilterOperator.EQ, FilterOperator.IN]
        elif "date" in field or "amount" in field or "price" in field:
            operators = [
                FilterOperator.EQ,
                FilterOperator.RANGE,
                FilterOperator.GT,
                FilterOperator.LT,
                FilterOperator.GTE,
                FilterOperator.LTE,
            ]
        elif isinstance(field, bool):
            operators = [FilterOperator.EQ]
        else:
            operators = [FilterOperator.EQ, FilterOperator.CONTAINS]

        filterable_fields.append(
            AvailableFilter(
                field=field,
                operators=operators,
                field_type="string",  # Simplified
                description=None,
            )
        )

    return DomainFiltersResponse(
        domain=domain.value,
        filterable_fields=filterable_fields,
        sortable_fields=config.sortable_fields,
        searchable_fields=config.searchable_fields,
        default_sort=config.default_sort,
    )
