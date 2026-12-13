from fastapi import HTTPException
from app.products.models import ProductReview
from app.products.schemas import ReviewCreate
from decimal import Decimal
from typing import List, Optional
from fastapi import HTTPException, status
from sqlalchemy import select, and_, or_, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.products.models import (
    Product,
    Category,
    Subcategory,
    ProductVariant,
    ProductStock,
    ProductBrandingArea,
)
from app.products.enums import ProductStatus, VisibilityType
from app.core.pagination import PaginatedParams, paginate_query
from app.core.cache import cached, invalidate_cache
from sqlalchemy.orm import joinedload


class CatalogService:
    """
    Service for public catalog browsing.
    Admin-managed product catalog with simplified visibility logic.
    """

    @staticmethod
    async def get_active_categories(db: AsyncSession) -> List[Category]:
        """
        Fetch all active categories with their active subcategories.
        """
        result = await db.execute(
            select(Category)
            .where(Category.is_active == True)
            .options(selectinload(Category.subcategories))
            .order_by(Category.display_order.asc())
        )
        return list(result.scalars().all())

    @staticmethod
    async def get_published_products(
        db: AsyncSession,
        params: PaginatedParams,
        include_drafts: bool = False,
        status_filter: Optional[ProductStatus] = None,
    ) -> dict:
        """
        Fetch products with pagination and filtering.

        Args:
            db: Database session
            params: Pagination parameters
            include_drafts: If True (admin), show all statuses including drafts
            status_filter: Filter by specific status

        Returns:
            Paginated product results
        """
        query = select(Product)

        # Status filtering
        if status_filter:
            query = query.where(Product.status == status_filter)
        else:
            if include_drafts:
                # Admins see everything except archived products
                query = query.where(Product.status != ProductStatus.ARCHIVED)
            else:
                # Public users only see published products
                query = query.where(Product.status == ProductStatus.PUBLISHED)

        # Visibility filtering (public catalog only shows PUBLIC visibility)
        if not include_drafts:
            from app.products.enums import ProductVisibility

            query = query.where(Product.visibility == VisibilityType.PUBLIC)
            query = query.where(Product.product_visibility == ProductVisibility.PUBLIC)

        # Eager load relationships
        query = query.options(
            selectinload(Product.variants).selectinload(ProductVariant.stock_record),
            selectinload(Product.subcategory).selectinload(Subcategory.category),
            selectinload(Product.specs),
            selectinload(Product.product_branding_areas).selectinload(ProductBrandingArea.reference_image),
            selectinload(Product.images),
            selectinload(Product.reviews),
            # vendor_ids / brand_stores (ProductRead) read curations -> must be eager-loaded in async
            selectinload(Product.curations),
        )

        # Apply pagination with search
        return await paginate_query(
            db=db,
            query=query,
            model=Product,
            params=params,
            search_fields=["name", "description", "meta_title", "meta_description"],
        )

    @staticmethod
    async def get_vendor_published_products(
        db: AsyncSession,
        params: PaginatedParams,
        vendor_id: int,
        status_filter: Optional[ProductStatus] = None,
        category_id: Optional[int] = None,
    ) -> dict:
        """
        Fetch products with pagination and filtering for a specific vendor catalog.
        """
        from sqlalchemy import or_, and_
        from app.products.enums import ProductVisibility
        from app.vendors.models import VendorCuration

        query = select(Product)

        if status_filter:
            query = query.where(Product.status == status_filter)
        else:
            query = query.where(Product.status == ProductStatus.PUBLISHED)

        # Baseline visibility filtering that applies to everyone
        query = query.where(Product.visibility == VisibilityType.PUBLIC)

        # Vendor-specific curation filtering
        query = query.outerjoin(
            VendorCuration,
            and_(
                Product.id == VendorCuration.product_id,
                VendorCuration.vendor_id == vendor_id,
            ),
        )

        query = query.where(
            or_(
                Product.product_visibility == ProductVisibility.PUBLIC,
                and_(
                    Product.product_visibility == ProductVisibility.VENDOR,
                    VendorCuration.vendor_id == vendor_id,
                ),
            )
        )

        if category_id:
            query = query.join(Product.subcategory).where(
                Subcategory.category_id == category_id
            )

        # Eager load relationships
        query = query.options(
            selectinload(Product.variants).selectinload(ProductVariant.stock_record),
            selectinload(Product.subcategory).selectinload(Subcategory.category),
            selectinload(Product.specs),
            selectinload(Product.product_branding_areas).selectinload(ProductBrandingArea.reference_image),
            selectinload(Product.images),
            selectinload(Product.reviews),
            # vendor_ids / brand_stores (ProductRead) read curations -> must be eager-loaded in async
            selectinload(Product.curations),
        )

        return await paginate_query(
            db=db,
            query=query,
            model=Product,
            params=params,
            search_fields=["name", "description", "meta_title", "meta_description"],
        )

    @staticmethod
    async def get_product_details(
        db: AsyncSession, slug: str, include_drafts: bool = False
    ) -> Optional[Product]:
        """
        Fetch full product details including variants, stock, and customization areas.

        Args:
            db: Database session
            slug: Product slug
            include_drafts: If True (admin), can view non-published products

        Returns:
            Product or None if not found/not accessible
        """
        query = (
            select(Product)
            .where(Product.slug == slug)
            .options(
                selectinload(Product.variants).selectinload(
                    ProductVariant.stock_record
                ),
                selectinload(Product.product_branding_areas).selectinload(ProductBrandingArea.reference_image),
                selectinload(Product.subcategory).selectinload(Subcategory.category),
                selectinload(Product.reviews),
                # Read by ProductRead (images, vendor_ids, brand_stores); lazy loads
                # here raise MissingGreenlet during serialization -> 500.
                selectinload(Product.images),
                selectinload(Product.curations),
            )
        )

        result = await db.execute(query)
        product = result.scalar_one_or_none()

        if not product:
            return None

        # Access control
        if not include_drafts:
            # Public users can only see published products with public visibility
            if product.status != ProductStatus.PUBLISHED:
                return None
            if product.visibility != VisibilityType.PUBLIC:
                return None

        # Exact swatch hex per colour name, read by Product.color_swatches
        from app.products.options_models import ProductOption, ProductOptionValue

        hex_rows = await db.execute(
            select(ProductOptionValue.value, ProductOptionValue.hex_code)
            .join(ProductOption, ProductOption.id == ProductOptionValue.option_id)
            .where(func.lower(ProductOption.name).in_(["color", "colour"]))
            .where(ProductOptionValue.hex_code.isnot(None))
        )
        product._color_hex_map = {v.strip().lower(): h for v, h in hex_rows.all()}

        return product

    @staticmethod
    async def filter_products_by_options(
        db: AsyncSession,
        params: PaginatedParams,
        option_value_ids: List[int],
        category_id: Optional[int] = None,
        subcategory_id: Optional[int] = None,
        min_price: Optional[float] = None,
        max_price: Optional[float] = None,
    ) -> dict:
        """
        Filter products by selected option values.

        Returns products that have variants matching ALL specified option values
        with available stock (quantity > 0).

        Args:
            db: Database session
            params: Pagination parameters
            option_value_ids: List of option value IDs to filter by (AND logic)
            category_id: Optional category filter
            subcategory_id: Optional subcategory filter
            min_price: Optional minimum price filter
            max_price: Optional maximum price filter

        Returns:
            Paginated product results
        """
        from app.products.options_models import ProductOptionValue

        # Base query for published products
        query = (
            select(Product)
            .where(Product.status == ProductStatus.PUBLISHED)
            .where(Product.visibility == VisibilityType.PUBLIC)
        )

        # Category/subcategory filters
        if category_id:
            query = query.join(Product.subcategory).where(
                Subcategory.category_id == category_id
            )

        if subcategory_id:
            query = query.where(Product.subcategory_id == subcategory_id)

        # Price range filters
        if min_price is not None:
            query = query.where(Product.base_price >= min_price)
        if max_price is not None:
            query = query.where(Product.base_price <= max_price)

        # Option value filtering logic
        if option_value_ids and len(option_value_ids) > 0:
            # Get the actual option values to extract their data
            result = await db.execute(
                select(ProductOptionValue)
                .where(ProductOptionValue.id.in_(option_value_ids))
                .options(selectinload(ProductOptionValue.option))
            )
            option_values = result.scalars().all()

            # Build a map of option_name -> value for matching
            option_filters = {}
            for opt_val in option_values:
                option_name = opt_val.option.name
                option_filters[option_name] = opt_val.value

            # Join with variants and stock
            query = (
                query.join(Product.variants)
                .join(ProductVariant.stock_record)
                .where(ProductStock.quantity > 0)
            )

            # For each option filter, ensure variant attributes contain the value
            # Note: This assumes attributes JSON structure like {"Size": "M", "Color": "Blue"}
            for option_name, option_value in option_filters.items():
                query = query.where(
                    func.json_extract(ProductVariant.attributes, f"$.{option_name}")
                    == option_value
                )

            # Distinct products (since we joined variants)
            query = query.distinct()

        # Eager load relationships
        query = query.options(
            selectinload(Product.variants).selectinload(ProductVariant.stock_record),
            selectinload(Product.subcategory).selectinload(Subcategory.category),
            selectinload(Product.specs),
            selectinload(Product.product_branding_areas).selectinload(ProductBrandingArea.reference_image),
            selectinload(Product.images),
            selectinload(Product.reviews),
            # vendor_ids / brand_stores (ProductRead) read curations -> must be eager-loaded in async
            selectinload(Product.curations),
        )

        # Apply pagination
        return await paginate_query(
            db=db,
            query=query,
            model=Product,
            params=params,
            search_fields=["name", "description"],
        )

    # ============================================================================
    # TRENDING PRODUCTS (Social Proof)
    # ============================================================================

    @staticmethod
    async def get_trending_products(
        db: AsyncSession, limit: int = 5, days: int = 30
    ) -> List[Product]:
        """
        Fetch top products based on sales frequency in the last N days.
        """
        from app.orders.models import OrderItem, Order
        from app.orders.enums import OrderStatus
        from datetime import datetime, timedelta

        since_date = datetime.utcnow() - timedelta(days=days)

        # Query top product IDs from OrderItems
        stmt = (
            select(OrderItem.product_id, func.count(OrderItem.id).label("order_count"))
            .join(Order)
            .where(Order.status != OrderStatus.CANCELLED)
            .where(Order.created_at >= since_date)
            .group_by(OrderItem.product_id)
            .order_by(func.count(OrderItem.id).desc())
            .limit(limit)
        )

        result = await db.execute(stmt)
        trending_data = result.all()

        if not trending_data:
            return []

        product_ids = [row[0] for row in trending_data]

        # Fetch full product details for these IDs
        products_stmt = (
            select(Product)
            .where(Product.id.in_(product_ids))
            .where(Product.status == ProductStatus.PUBLISHED)
            .where(Product.visibility == VisibilityType.PUBLIC)
            .options(
                selectinload(Product.variants).selectinload(
                    ProductVariant.stock_record
                ),
                selectinload(Product.product_branding_areas).selectinload(ProductBrandingArea.reference_image),
                selectinload(Product.subcategory).selectinload(Subcategory.category),
                selectinload(Product.reviews),
                # vendor_ids / brand_stores (ProductRead) read curations -> must be eager-loaded in async
                selectinload(Product.curations),
            )
        )

        products_result = await db.execute(products_stmt)
        products = list(products_result.scalars().all())

        # Sort products by the original trend order
        product_map = {p.id: p for p in products}
        sorted_products = []
        for pid in product_ids:
            if pid in product_map:
                sorted_products.append(product_map[pid])

        return sorted_products

    # ============================================================================
    # QUERY HELPER METHODS (P1.2: Centralized DB access)
    # ============================================================================

    @staticmethod
    async def get_product_by_id(db: AsyncSession, product_id: int) -> Optional[Product]:
        """
        Get product by ID (simple lookup).
        Returns None if not found.
        """
        result = await db.execute(select(Product).where(Product.id == product_id))
        return result.scalar_one_or_none()

    @staticmethod
    async def get_url_redirect(db: AsyncSession, old_path: str):
        """
        Get URL redirect by old path for SEO redirects.
        Returns None if no redirect exists.
        """
        from app.products.models import UrlRedirect

        result = await db.execute(
            select(UrlRedirect).where(UrlRedirect.old_path == old_path)
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def get_products_listing(
        db: AsyncSession,
        page: int = 1,
        size: int = 10,
        search: Optional[str] = None,
        min_price: Optional[Decimal] = None,
        max_price: Optional[Decimal] = None,
        category_ids: List[int] = [],
        subcategory_ids: List[int] = [],
        in_stock: bool = False,
        sort: str = "latest",
    ) -> dict:
        """
        Public Product Listing API Service.
        Supports complex filtering, sorting, and pagination.
        """
        from app.products.enums import ProductVisibility
        
        # Base query: Only published and public products
        query = (
            select(Product)
            .where(Product.status == ProductStatus.PUBLISHED)
            .where(Product.visibility == VisibilityType.PUBLIC)
            .where(Product.product_visibility == ProductVisibility.PUBLIC)
        )

        # Joins needed for filtering/loading
        query = query.join(Product.subcategory).join(Subcategory.category)

        # 1. Search (partial match on name)
        if search:
            query = query.where(Product.name.ilike(f"%{search}%"))

        # 2. Price Filtering (using offer_price if available, else base_price)
        # Per user request: "price validation use offer_price"
        effective_price = func.coalesce(Product.offer_price, Product.base_price)
        
        if min_price is not None:
            query = query.where(effective_price >= min_price)
        if max_price is not None:
            query = query.where(effective_price <= max_price)

        # 3. Category & Subcategory Filtering
        # Logic:
        # - category + subcategory: BOTH must satisfy
        # - only category: all subcategories under it
        # - only subcategory: ignore category
        if subcategory_ids:
            query = query.where(Product.subcategory_id.in_(subcategory_ids))
        
        if category_ids:
            query = query.where(Subcategory.category_id.in_(category_ids))

        # 4. Stock Filtering
        # In-stock = True -> stock > 0 across all variants
        if in_stock:
            # Join variants and check total stock or if any variant has stock > 0
            query = query.join(Product.variants).group_by(Product.id).having(func.sum(ProductVariant.stock) > 0)
        else:
            # Even if not filtering for in_stock, we should group by Product.id
            # to handle potential duplicates from joins (though not strictly needed if we don't join M2M)
            pass

        # 5. Sorting
        if sort == "price_asc":
            query = query.order_by(effective_price.asc())
        elif sort == "price_desc":
            query = query.order_by(effective_price.desc())
        else:  # "latest" or default
            query = query.order_by(Product.created_at.desc())

        # Eager Load for response efficiency
        query = query.options(
            joinedload(Product.subcategory).joinedload(Subcategory.category),
            selectinload(Product.images),
            selectinload(Product.variants)
        )

        # Pagination logic. Count the subquery's own rows: count(Product.id) here would
        # reference the outer products table and cross-join it (N x N total).
        count_query = select(func.count()).select_from(query.order_by(None).subquery())
        total_result = await db.execute(count_query)
        total = total_result.scalar_one()

        offset = (page - 1) * size
        results = await db.execute(query.offset(offset).limit(size))
        items = results.scalars().all()

        total_pages = (total + size - 1) // size if size > 0 else 0

        return {
            "page": page,
            "size": size,
            "total": total,
            "total_pages": total_pages,
            "items": items,
        }


class ReviewService:
    """
    Service for managing product reviews and ratings.
    """

    @staticmethod
    async def create_review(
        db: AsyncSession, user_id: int, review_in: ReviewCreate
    ) -> ProductReview:
        """
        Create a new product review and update product aggregates.
        """
        from app.products.models import ProductReview

        # Check if user already reviewed this product
        existing = await db.execute(
            select(ProductReview).where(
                and_(
                    ProductReview.product_id == review_in.product_id,
                    ProductReview.user_id == user_id,
                )
            )
        )
        if existing.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="You have already reviewed this product",
            )

        db_review = ProductReview(**review_in.dict(), user_id=user_id)
        db.add(db_review)
        await db.flush()

        # Update aggregator on product
        await ReviewService.recalculate_product_rating(db, review_in.product_id)

        return db_review

    @staticmethod
    async def recalculate_product_rating(db: AsyncSession, product_id: int):
        """
        Recalculate average rating and review count for a product.
        """
        from app.products.models import ProductReview

        result = await db.execute(
            select(func.avg(ProductReview.rating), func.count(ProductReview.id)).where(
                and_(
                    ProductReview.product_id == product_id,
                    ProductReview.is_published == True,
                )
            )
        )
        row = result.fetchone()
        if not row:
            return

        avg, count = row
        product = await db.get(Product, product_id)
        if product:
            product.average_rating = Decimal(str(avg or 0)).quantize(Decimal("0.01"))
            product.review_count = count
