"""
Public Product Catalog Routes
==============================

Public-facing product browsing and search endpoints.
No authentication required (optional auth for enhanced features).

Endpoints:
- GET /categories - Category hierarchy
- GET /browse - Product catalog with filters
- GET /item/{slug} - Product detail pages
- GET /filter - Advanced filtering by options
"""

from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query, status, Response
from fastapi.responses import RedirectResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List, Optional
from decimal import Decimal

from app.core.db import get_session
from app.core.ratelimit import rate_limit
from app.core.cache import cache_service
from app.core.pagination import PaginatedParams, PaginatedResponse
from app.auth.dependencies import get_optional_current_user, get_current_active_user
from app.users.models import User
from app.products.service import CatalogService
from app.products.schemas import (
    CategoryRead,
    ProductRead,
    ReviewCreate,
    ReviewRead,
    CatalogLeadCreate,
)
from app.products.models import UrlRedirect, CatalogLead, Product
from app.products.enums import ProductStatus
from app.products.listing_schemas import ProductListingResponse
from app.products.catalogue_service import CataloguePDFService
from app.core.models import SystemTask, TaskStatus, TaskType
from app.core.schemas import TaskResponse
from app.core.celery_app import celery_app

router = APIRouter(prefix="/products", tags=["PUBLIC - PRODUCTS"])


@router.get(
    "/categories",
    response_model=List[CategoryRead],
    tags=["PUBLIC - PRODUCTS"],
    summary="Get all product categories",
    dependencies=[Depends(rate_limit(60, 60))],
    description="""
    Retrieve complete category hierarchy with subcategories.
    
    **Access Control:**
    - **Role Required**: None (Public endpoint)
    - **Scope**: Public
    - **Rate Limited**: No
    
    **Returns:**
    - All active categories
    - Nested subcategories within each category
    - Used for navigation menus and category browsing
    
    **Caching:**
    - Heavily cached (5 minutes)
    - Safe for frequent polling
    
    **Example Success Response (200):**
    ```json
    [
      {
        "id": 1,
        "name": "Electronics",
        "slug": "electronics",
        "description": "Tech gadgets and electronic items",
        "image_url": "https://cdn.biggift.com/categories/electronics.jpg",
        "is_active": true,
        "display_order": 1,
        "subcategories": [
          {
            "id": 10,
            "name": "Smart Devices",
            "slug": "smart-devices",
            "category_id": 1,
            "is_active": true,
            "display_order": 1
          }
        ]
      }
    ]
    ```
    
    **Use Cases:**
    - Main navigation menu
    - Category filter dropdowns
    - Catalog organization
    """,
)
async def get_categories(db: AsyncSession = Depends(get_session)):
    """
    Retrieve all active categories and their subcategories.
    Used for main navigation and structural browsing.
    """
    # Check cache first
    cache_key = "products:categories:all"
    cached_data = await cache_service.get(cache_key)
    if cached_data:
        return cached_data

    # Cache miss - fetch from database
    categories = await CatalogService.get_active_categories(db)

    # Convert to Pydantic for caching (let FastAPI serialize)
    from app.products.schemas import CategoryRead

    serialized_categories = [
        CategoryRead.model_validate(cat).model_dump() for cat in categories
    ]

    # Store in cache
    await cache_service.set(cache_key, serialized_categories, ttl=600)

    return categories  # Return ORM objects, FastAPI will serialize


@router.get(
    "/",
    response_model=ProductListingResponse,
    tags=["PUBLIC - PRODUCTS"],
    summary="Public Product Listing API",
    description="""
    Production-grade Product Listing API with advanced filtering, sorting, and pagination.
    
    **Filtering Rules:**
    1. **category_ids**: filter by parent category
    2. **subcategory_ids**: filter by specific subcategories
    3. **category + subcategory together**: must satisfy BOTH conditions
    4. **only category**: include all subcategories under it
    5. **only subcategory**: ignore category
    
    **Price Validation:**
    - Uses `offer_price` if available, otherwise `base_price`.
    """,
)
async def get_products_listing(
    page: int = Query(1, ge=1),
    size: int = Query(10, ge=1, le=100),
    search: Optional[str] = Query(None),
    min_price: Optional[Decimal] = Query(None),
    max_price: Optional[Decimal] = Query(None),
    category_ids: List[int] = Query([]),
    subcategory_ids: List[int] = Query([]),
    in_stock: bool = Query(False),
    sort: str = Query("latest"),
    db: AsyncSession = Depends(get_session),
):
    """
    Unified public product listing endpoint.
    """
    result = await CatalogService.get_products_listing(
        db=db,
        page=page,
        size=size,
        search=search,
        min_price=min_price,
        max_price=max_price,
        category_ids=category_ids,
        subcategory_ids=subcategory_ids,
        in_stock=in_stock,
        sort=sort,
    )

    items = []
    for p in result["items"]:
        # Calculate stock availability
        has_stock = sum(v.stock for v in p.variants) > 0
        
        # Collect all image URLs
        images = [img.image_url for img in p.images]
        
        items.append({
            "id": p.id,
            "name": p.name,
            "slug": p.slug,
            "pricing": {
                "base_price": p.base_price,
                "offer_price": p.offer_price
            },
            "media": {
                "thumbnail": p.thumbnail_url or (images[0] if images else None),
                "images": images
            },
            "category": {
                "id": p.subcategory.category.id,
                "name": p.subcategory.category.name
            },
            "subcategory": {
                "id": p.subcategory.id,
                "name": p.subcategory.name
            },
            "attributes": {
                "in_stock": has_stock
            },
            "actions": {
                "can_add_to_cart": has_stock,
                "can_customize": p.is_customizable
            }
        })

    return {
        "page": result["page"],
        "size": result["size"],
        "total": result["total"],
        "total_pages": result["total_pages"],
        "filters_applied": {
            "search": search,
            "category_ids": category_ids,
            "subcategory_ids": subcategory_ids,
            "price_range": {
                "min": min_price,
                "max": max_price
            },
            "in_stock": in_stock
        },
        "items": items
    }


@router.get(
    "/browse",
    response_model=PaginatedResponse[ProductRead],
    tags=["PUBLIC - PRODUCTS"],
    summary="Browse product catalog",
    description="""
    Browse published products with advanced filtering, sorting, and pagination.
    
    **Access Control:**
    - **Role Required**: None (Public endpoint)
    - **Optional Auth**: Admins can see draft products when authenticated
    - **Scope**: Public
    
    **Filtering Options:**
    - `status`: Filter by PUBLISHED, DRAFT (admin only), ARCHIVED
    - `category_id`: Filter by category
    - `subcategory_id`: Filter by subcategory
    - `vendor_id`: Filter by vendor/brand store
    - `min_price`, `max_price`: Price range filtering
    - `search`: Full-text search in name and description
    - `is_customizable`: Filter customizable products
    
    **Sorting:**
    - `sort_by`: name, price, created_at, popularity
    - `sort_order`: asc, desc
    
    **Pagination:**
    - `page`: Page number (default: 1)
    - `page_size`: Items per page (default: 20, max: 100)
    
    **Caching:**
    - Public results cached for 2 minutes
    - Cache key includes all filter parameters
    
    **Performance:**
    - Optimized with database indexing
    - Cached for public queries
    - Supports high traffic
    """,
    responses={
        422: {
            "description": "Validation Error - Invalid filter parameters",
            "content": {
                "application/json": {
                    "example": {
                        "error": "Validation failed",
                        "details": [
                            {
                                "field": "page",
                                "message": "ensure this value is greater than 0",
                                "type": "value_error.number",
                            }
                        ],
                        "status_code": 422,
                        "path": "/api/v1/products/browse",
                    }
                }
            },
        }
    },
)
async def browse_catalog(
    status: Optional[ProductStatus] = None,
    params: PaginatedParams = Depends(),
    db: AsyncSession = Depends(get_session),
    current_user: Optional[User] = Depends(get_optional_current_user),
):
    """
    Paginated endpoint to browse published products.
    Includes advanced filtering and sorting via global standard.
    Admins can also see drafts.
    """
    from app.core.permissions import PRODUCT_APPROVE
    from app.rbac.services import PermissionResolver

    # Check if user is admin or should see drafts
    include_drafts = False
    if current_user:
        user_perms = await PermissionResolver.resolve_user_permissions(db, current_user)
        if PermissionResolver.check_permission(
            current_user, user_perms, PRODUCT_APPROVE
        ):
            include_drafts = True

    # Caching Logic for Browse
    from app.core.cache import cache_service

    # Create a stable cache key
    cache_key = (
        f"products:browse:{status}:{params.page}:{params.page_size}:{include_drafts}"
    )

    cached_data = await cache_service.get(cache_key)
    if cached_data:
        return cached_data

    result = await CatalogService.get_published_products(
        db,
        params=params,
        include_drafts=include_drafts,
        status_filter=status,
    )

    # Convert SQLAlchemy models to Pydantic schemas then to dicts
    serialized_result = {
        "data": [
            ProductRead.model_validate(product).model_dump()
            for product in result["data"]
        ],
        "meta": result["meta"],
    }

    # Cache the serialized result
    await cache_service.set(cache_key, serialized_result, ttl=300)

    return serialized_result


@router.get(
    "/item/{slug}",
    response_model=ProductRead,
    dependencies=[Depends(rate_limit(60, 60))],
    tags=["PUBLIC - PRODUCTS"],
    summary="Get product details by slug",
    description="""
    Retrieve complete product information using URL-friendly slug identifier.
    
    **Access Control:**
    - **Role Required**: None (Public endpoint)
    - **Optional Auth**: Admins can see draft products
    - **Scope**: Public
    - **Rate Limit**: 60 requests per minute per IP
    
    **Product Slug:**
    - Auto-generated from product name (e.g., "premium-leather-wallet-789")
    - Includes product ID for uniqueness
    - SEO-friendly URL structure
    - Stable across name changes (301 redirects handled)
    
    **Returns:**
    - Complete product details
    - All product images
    - Vendor information
    - Stock availability
    - Customization options (if applicable)
    - Product variants (size, color, etc.)
    - Reviews and ratings summary
    
    **SEO Features:**
    - 301 redirects for changed slugs
    - Canonical URL support
    - Product not found returns 404
    
    **Use Cases:**
    - Product detail pages
    - Product previews
    - Sharing product links
    - Cart item details
    """,
    responses={
        404: {"description": "Not Found - Product does not exist or is unavailable"},
        429: {"description": "Too Many Requests - Rate limit exceeded"},
    },
)
async def get_product_details(
    slug: str,
    db: AsyncSession = Depends(get_session),
    current_user: Optional[User] = Depends(get_optional_current_user),
):
    """
    Fetch full details for a product by slug.
    Includes 301 redirect logic for changed slugs or discontinued products.
    """
    from app.core.permissions import PRODUCT_APPROVE
    from app.rbac.services import PermissionResolver

    # Check if user is admin
    include_drafts = False
    if current_user:
        user_perms = await PermissionResolver.resolve_user_permissions(db, current_user)
        if PermissionResolver.check_permission(
            current_user, user_perms, PRODUCT_APPROVE
        ):
            include_drafts = True

    # Check cache first (cache key includes auth status)
    cache_key = f"products:item:{slug}:{include_drafts}"
    cached_data = await cache_service.get(cache_key)
    if cached_data:
        return cached_data

    # 1. Fetch product
    product = await CatalogService.get_product_details(
        db, slug, include_drafts=include_drafts
    )

    if product:
        # Serialize and cache
        from app.products.schemas import ProductRead

        serialized_product = ProductRead.model_validate(product).model_dump()
        await cache_service.set(cache_key, serialized_product, ttl=300)
        return product

    # 2. Check for 301 Redirects (SEO Stability) - P1.2: Use service layer
    current_path = f"/item/{slug}"
    redirect = await CatalogService.get_url_redirect(db, current_path)

    if redirect:
        return RedirectResponse(
            url=redirect.new_path, status_code=status.HTTP_301_MOVED_PERMANENTLY
        )

    # 3. Not found
    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail="Product not found or unavailable.",
    )


@router.get(
    "/filter",
    response_model=PaginatedResponse[ProductRead],
    tags=["PUBLIC - PRODUCTS"],
    summary="Filter Products by Options",
    dependencies=[Depends(rate_limit(60, 60))],
    description="""
    Advanced product filtering by option values.
    
    Supports:
    - Multiple option value selection (AND logic)
    - Category/subcategory filtering
    - Price range filtering
    - Stock availability filtering
    
    Example:
        GET /filter?option_value_ids=12,21&category_id=2&min_price=500&max_price=2000
    """,
)
async def filter_products(
    params: PaginatedParams = Depends(),
    option_value_ids: Optional[str] = Query(
        None, description="Comma-separated option value IDs"
    ),
    category_id: Optional[int] = Query(None, description="Filter by category"),
    subcategory_id: Optional[int] = Query(None, description="Filter by subcategory"),
    min_price: Optional[float] = Query(None, description="Minimum price filter"),
    max_price: Optional[float] = Query(None, description="Maximum price filter"),
    in_stock_only: bool = Query(False, description="Show only products in stock"),
    db: AsyncSession = Depends(get_session),
):
    """
    Filter products by dynamic option values (e.g., size=Large, color=Blue).

    Supports multiple option values with AND logic:
    - option_value_ids=12,21 means products matching BOTH values

    Combined with standard filters for comprehensive product discovery.
    """
    # Parse option_value_ids from comma-separated string to List[int]
    parsed_ids = []
    if option_value_ids:
        try:
            parsed_ids = [
                int(id_str.strip())
                for id_str in option_value_ids.split(",")
                if id_str.strip()
            ]
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid format for option_value_ids. Must be comma-separated integers.",
            )

    return await CatalogService.filter_products_by_options(
        db=db,
        params=params,
        option_value_ids=parsed_ids,
        category_id=category_id,
        subcategory_id=subcategory_id,
        min_price=min_price,
        max_price=max_price,
    )


@router.post(
    "/{product_id}/reviews",
    response_model=ReviewRead,
    tags=["PUBLIC - PRODUCTS"],
    summary="Submit a product review",
    dependencies=[Depends(rate_limit(5, 60))],
)
async def create_product_review(
    product_id: int,
    review_in: ReviewCreate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Submit a review for a product.
    Only one review per user per product is allowed.

    **Rate Limit:** 5 requests per minute (prevents review spam)
    """
    from app.products.review_service import ReviewService

    # Ensure product_id in path matches body or just override
    review_in.product_id = product_id

    return await ReviewService.create_review(db, current_user.id, review_in)


@router.get(
    "/trending",
    response_model=List[ProductRead],
    tags=["PUBLIC - PRODUCTS"],
    summary="Get trending products",
    dependencies=[Depends(rate_limit(30, 60))],
    description="""
    Retrieve top-selling products based on sales frequency in the last 30 days.
    
    **Caching:**
    - Results are cached for 1 hour to optimize performance.
    """,
)
async def get_trending_products(
    limit: int = Query(5, ge=1, le=20),
    db: AsyncSession = Depends(get_session),
):
    """
    Fetch top products by order frequency.
    Used for social proof and dynamic discovery.
    """
    cache_key = f"products:trending:{limit}"
    cached_data = await cache_service.get(cache_key)
    if cached_data:
        return cached_data

    products = await CatalogService.get_trending_products(db, limit=limit)

    # Serialize for caching
    serialized_products = [ProductRead.model_validate(p).model_dump() for p in products]
    await cache_service.set(cache_key, serialized_products, ttl=3600)

    return products


@router.post(
    "/catalogue/generate",
    response_model=TaskResponse,
    tags=["PUBLIC - PRODUCTS"],
    summary="Generate a custom product catalogue asynchronously",
    dependencies=[Depends(rate_limit(5, 60))],
)
async def generate_catalogue(
    lead_in: CatalogLeadCreate,
    db: AsyncSession = Depends(get_session),
):
    """
    Trigger dynamic PDF catalogue generation asynchronously.
    Captures lead info and returns a task_id for polling.
    """
    # 1. Capture Lead
    lead = CatalogLead(
        full_name=lead_in.full_name,
        email=lead_in.email,
        company_name=lead_in.company_name,
        phone_number=lead_in.phone_number,
        source_url="/api/v1/products/catalogue/generate",
    )
    db.add(lead)
    await db.flush()

    # 2. Fetch Product IDs (efficiently)
    from app.products.models import Subcategory
    query = select(Product.id).where(Product.status == ProductStatus.PUBLISHED)

    if lead_in.category_id:
        query = query.join(Subcategory).where(
            Subcategory.category_id == lead_in.category_id
        )

    if lead_in.theme_id:
        # A theme's own product list (Kit/KitItem are order snapshots, not definitions).
        from app.themes.models import ThemeProduct
        query = query.join(ThemeProduct, ThemeProduct.product_id == Product.id).where(
            ThemeProduct.theme_id == lead_in.theme_id,
            ThemeProduct.is_excluded.is_(False),
        )

    result = await db.execute(query.limit(100))
    selected_product_ids: list[int] = [int(r) for r in result.scalars().all()]

    if not selected_product_ids:
        raise HTTPException(
            status_code=404, detail="No products found for the selected criteria."
        )

    # 3. Create SystemTask to track generation
    import uuid
    task_id = str(uuid.uuid4())
    system_task = SystemTask(
        task_id=task_id,
        task_type=TaskType.CATALOG_PDF,
        status=TaskStatus.PENDING,
        metadata_json={
            "lead_id": lead.id,
            "product_count": len(selected_product_ids)
        }
    )
    db.add(system_task)
    
    # Commit so the task can see the records
    await db.commit()
    await db.refresh(system_task)

    # 4. Trigger Celery Task via string name to avoid linter type confusion
    celery_app.send_task(
        "generate_catalogue_task",
        args=(system_task.id, selected_product_ids),
        kwargs={"title": "BIGWISH PRODUCT CATALOGUE"}
    )

    return system_task
