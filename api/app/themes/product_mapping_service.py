"""
Theme Product Mapping Service

Handles product-to-theme mapping logic including category-based selection,
manual selection, and hybrid mode.
"""

from typing import List, Dict, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import and_, select

from app.themes.models import Theme, ThemeProduct
from app.themes.enums import ProductSelectionMode
from app.products.models import Product, Category, Subcategory
from app.users.models import User


class ThemeProductMappingService:
    """
    Service for managing product-to-theme mappings.

    Supports three selection modes:
    - MANUAL: Explicit product IDs
    - CATEGORY_BASED: All products in category/subcategory
    - HYBRID: Category + manual additions/exclusions
    """

    @staticmethod
    async def add_product_to_theme(
        db: AsyncSession,
        theme: Theme,
        product_id: int,
        user: User,
        display_order: Optional[int] = None,
    ) -> ThemeProduct:
        """
        Add a product to a theme.

        Args:
            db: Database session
            theme: Theme to add product to
            product_id: Product ID to add
            user: User adding the product
            display_order: Optional display order

        Returns:
            Created ThemeProduct instance

        Raises:
            ValueError: If product already exists in theme or validation fails
        """
        # Check if product already exists in theme
        stmt = select(ThemeProduct).where(
            and_(
                ThemeProduct.theme_id == theme.id, ThemeProduct.product_id == product_id
            )
        )
        result = await db.execute(stmt)
        existing = result.scalar_one_or_none()

        if existing:
            raise ValueError(f"Product {product_id} already exists in theme {theme.id}")

        # Validate product exists and is eligible
        stmt = select(Product).where(Product.id == product_id)
        result = await db.execute(stmt)
        product = result.scalar_one_or_none()

        if not product:
            raise ValueError(f"Product {product_id} not found")

        # Validate tenant isolation for vendor themes
        if theme.vendor_id:
            if product.vendor_id != theme.vendor_id and not product.is_platform_shared:
                raise ValueError(
                    f"Vendor theme can only include own products or platform-shared products"
                )

        # Determine display order
        if display_order is None:
            # Get max display order
            stmt = select(ThemeProduct).where(ThemeProduct.theme_id == theme.id)
            result = await db.execute(stmt)
            max_order = len(result.scalars().all())
            display_order = max_order

        # Create mapping
        theme_product = ThemeProduct(
            theme_id=theme.id,
            product_id=product_id,
            display_order=display_order,
            is_excluded=False,
            added_by_user_id=user.id,
        )

        db.add(theme_product)
        await db.commit()
        await db.refresh(theme_product)

        return theme_product

    @staticmethod
    async def remove_product_from_theme(
        db: AsyncSession, theme: Theme, product_id: int
    ) -> bool:
        """
        Remove a product from a theme.

        Args:
            db: Database session
            theme: Theme to remove product from
            product_id: Product ID to remove

        Returns:
            True if removed, False if not found
        """
        stmt = select(ThemeProduct).where(
            and_(
                ThemeProduct.theme_id == theme.id, ThemeProduct.product_id == product_id
            )
        )
        result = await db.execute(stmt)
        theme_product = result.scalar_one_or_none()

        if not theme_product:
            return False

        await db.delete(theme_product)
        await db.commit()

        return True

    @staticmethod
    async def get_theme_products(
        db: AsyncSession, theme: Theme, include_excluded: bool = False
    ) -> List[Product]:
        """
        Get all products in a theme based on selection mode.

        Args:
            db: Database session
            theme: Theme to get products for
            include_excluded: Whether to include excluded products (for HYBRID mode)

        Returns:
            List of Product instances
        """
        if theme.selection_mode == ProductSelectionMode.MANUAL:
            # Manual mode: only explicitly added products
            stmt = (
                select(Product)
                .join(ThemeProduct, ThemeProduct.product_id == Product.id)
                .where(ThemeProduct.theme_id == theme.id)
            )

            if not include_excluded:
                stmt = stmt.where(ThemeProduct.is_excluded == False)

            result = await db.execute(stmt.order_by(ThemeProduct.display_order))
            return list(result.scalars().all())

        elif theme.selection_mode == ProductSelectionMode.CATEGORY_BASED:
            # Category-based: all products in category/subcategory
            stmt = select(Product).where(Product.status == "PUBLISHED")

            if theme.subcategory_id:
                stmt = stmt.where(Product.subcategory_id == theme.subcategory_id)
            elif theme.category_id:
                # Get all subcategories in category
                sub_stmt = select(Subcategory.id).where(
                    Subcategory.category_id == theme.category_id
                )
                sub_result = await db.execute(sub_stmt)
                subcategory_ids = sub_result.scalars().all()
                stmt = stmt.where(Product.subcategory_id.in_(subcategory_ids))

            result = await db.execute(stmt.order_by(Product.name))
            return list(result.scalars().all())

        elif theme.selection_mode == ProductSelectionMode.HYBRID:
            # Hybrid: category products + manual additions - exclusions

            # Get category products
            category_products = set()

            if theme.subcategory_id or theme.category_id:
                stmt = select(Product).where(Product.status == "PUBLISHED")

                if theme.subcategory_id:
                    stmt = stmt.where(Product.subcategory_id == theme.subcategory_id)
                elif theme.category_id:
                    sub_stmt = select(Subcategory.id).where(
                        Subcategory.category_id == theme.category_id
                    )
                    sub_result = await db.execute(sub_stmt)
                    subcategory_ids = sub_result.scalars().all()
                    stmt = stmt.where(Product.subcategory_id.in_(subcategory_ids))

                result = await db.execute(stmt)
                category_products = set(p.id for p in result.scalars().all())

            # Get manual additions
            add_stmt = select(ThemeProduct.product_id).where(
                and_(
                    ThemeProduct.theme_id == theme.id, ThemeProduct.is_excluded == False
                )
            )
            add_result = await db.execute(add_stmt)
            manual_additions = set(add_result.scalars().all())

            # Get exclusions
            exc_stmt = select(ThemeProduct.product_id).where(
                and_(
                    ThemeProduct.theme_id == theme.id, ThemeProduct.is_excluded == True
                )
            )
            exc_result = await db.execute(exc_stmt)
            exclusions = set(exc_result.scalars().all())

            # Combine: (category + manual) - exclusions
            final_product_ids = (category_products | manual_additions) - exclusions

            # Fetch products
            stmt = (
                select(Product)
                .where(Product.id.in_(final_product_ids))
                .order_by(Product.name)
            )
            result = await db.execute(stmt)
            return list(result.scalars().all())

        return []

    @staticmethod
    async def exclude_product_from_theme(
        db: AsyncSession, theme: Theme, product_id: int, user: User
    ) -> ThemeProduct:
        """
        Exclude a product from a theme (for HYBRID mode).

        Args:
            db: Database session
            theme: Theme to exclude product from
            product_id: Product ID to exclude
            user: User performing exclusion

        Returns:
            ThemeProduct instance with is_excluded=True
        """
        if theme.selection_mode != ProductSelectionMode.HYBRID:
            raise ValueError("Product exclusion only supported in HYBRID mode")

        # Check if product already has a mapping
        stmt = select(ThemeProduct).where(
            and_(
                ThemeProduct.theme_id == theme.id, ThemeProduct.product_id == product_id
            )
        )
        result = await db.execute(stmt)
        existing = result.scalar_one_or_none()

        if existing:
            existing.is_excluded = True
            await db.commit()
            return existing

        # Create exclusion mapping
        theme_product = ThemeProduct(
            theme_id=theme.id,
            product_id=product_id,
            display_order=0,
            is_excluded=True,
            added_by_user_id=user.id,
        )

        db.add(theme_product)
        await db.commit()
        await db.refresh(theme_product)

        return theme_product

    @staticmethod
    async def reorder_theme_products(
        db: AsyncSession, theme: Theme, product_order: List[int]
    ) -> bool:
        """
        Reorder products in a theme.

        Args:
            db: Database session
            theme: Theme to reorder products for
            product_order: List of product IDs in desired order

        Returns:
            True if successful
        """
        for idx, product_id in enumerate(product_order):
            stmt = select(ThemeProduct).where(
                and_(
                    ThemeProduct.theme_id == theme.id,
                    ThemeProduct.product_id == product_id,
                )
            )
            result = await db.execute(stmt)
            theme_product = result.scalar_one_or_none()

            if theme_product:
                theme_product.display_order = idx

        await db.commit()
        return True
