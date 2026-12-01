"""
Theme Stock Availability Service

Handles real-time stock availability checking for themes.
"""

from typing import Dict, List, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.themes.models import Theme, ThemeProduct
from app.products.models import Product, ProductVariant, ProductStock


class ThemeStockService:
    """
    Service for checking theme stock availability.

    Rules:
    - Theme is available only if ALL products are available
    - One unavailable product = entire theme unavailable
    - Stock is checked in real-time (not cached)
    """

    @staticmethod
    async def check_theme_availability(
        db: AsyncSession, theme: Theme
    ) -> Dict[str, Any]:
        """
        Check if theme is available for ordering.

        Args:
            db: Database session
            theme: Theme to check

        Returns:
            Dict with availability status:
            {
                "is_available": bool,
                "unavailable_products": List[Dict],
                "total_products": int,
                "available_products": int
            }
        """
        # 1. Get products in theme (eager loaded via theme.theme_products)
        # If not loaded, fetch them in a single query
        theme_products = getattr(theme, "theme_products", [])
        if not theme_products:
            stmt = (
                select(ThemeProduct)
                .where(ThemeProduct.theme_id == theme.id)
                .where(ThemeProduct.is_excluded == False)
                .options(
                    selectinload(ThemeProduct.product)
                    .selectinload(Product.variants)
                    .selectinload(ProductVariant.stock_record)
                )
            )
            result = await db.execute(stmt)
            theme_products = result.scalars().all()
        else:
            # Filter in-memory if already loaded
            theme_products = [tp for tp in theme_products if not tp.is_excluded]

        if not theme_products:
            return {
                "is_available": False,
                "unavailable_products": [],
                "total_products": 0,
                "available_products": 0,
                "error": "Theme has no products",
            }

        unavailable_products = []
        available_count = 0

        for theme_product in theme_products:
            product = theme_product.product

            if not product:
                unavailable_products.append(
                    {
                        "product_id": theme_product.product_id,
                        "reason": "Product not found",
                    }
                )
                continue

            # Check product status
            if product.status != "PUBLISHED":
                unavailable_products.append(
                    {
                        "product_id": product.id,
                        "product_name": product.name,
                        "reason": f"Product not published (status: {product.status})",
                    }
                )
                continue

            # Check stock availability (In-memory using pre-loaded variants)
            stock_available = ThemeStockService._check_product_stock_sync(product)

            if not stock_available:
                unavailable_products.append(
                    {
                        "product_id": product.id,
                        "product_name": product.name,
                        "reason": "Out of stock",
                    }
                )
                continue

            available_count += 1

        return {
            "is_available": len(unavailable_products) == 0,
            "unavailable_products": unavailable_products,
            "total_products": len(theme_products),
            "available_products": available_count,
        }

    @staticmethod
    def _check_product_stock_sync(product: Product) -> bool:
        """
        Check if product has stock available (Synchronous/In-memory).
        Assumes variants and stock_records are already loaded.
        """
        variants = product.variants

        if not variants:
            # No variants - check base product stock
            # For now, assume products without variants are always available
            return True

        # Check if any variant has stock
        for variant in variants:
            stock = variant.stock_record

            if stock:
                if stock.quantity > 0:
                    return True
                if getattr(stock, "allow_backorder", False):
                    # Note: check if allow_backorder exists on ProductStock
                    return True

        return False

    @staticmethod
    async def get_stock_summary(db: AsyncSession, theme: Theme) -> Dict[str, Any]:
        """
        Get detailed stock summary for theme.
        Optimized to use pre-loaded products, variants and stock.
        """
        # Get products (same logic as check_theme_availability)
        theme_products = getattr(theme, "theme_products", [])
        if not theme_products:
            stmt = (
                select(ThemeProduct)
                .where(ThemeProduct.theme_id == theme.id)
                .where(ThemeProduct.is_excluded == False)
                .options(
                    selectinload(ThemeProduct.product)
                    .selectinload(Product.variants)
                    .selectinload(ProductVariant.stock_record)
                )
            )
            result = await db.execute(stmt)
            theme_products = result.scalars().all()
        else:
            theme_products = [tp for tp in theme_products if not tp.is_excluded]

        product_stock_summary = []

        for theme_product in theme_products:
            product = theme_product.product
            if not product:
                continue

            variants = product.variants
            variant_stock = []
            total_stock = 0

            for variant in variants:
                stock = variant.stock_record
                if stock:
                    variant_stock.append(
                        {
                            "variant_id": variant.id,
                            "variant_name": variant.name,
                            "stock_quantity": stock.quantity,
                            "allow_backorder": getattr(stock, "allow_backorder", False),
                        }
                    )
                    total_stock += stock.quantity

            product_stock_summary.append(
                {
                    "product_id": product.id,
                    "product_name": product.name,
                    "product_sku": product.sku,
                    "total_stock": total_stock,
                    "variants": variant_stock,
                    "is_available": total_stock > 0
                    or any(v.get("allow_backorder") for v in variant_stock),
                }
            )

        return {
            "theme_id": theme.id,
            "theme_title": theme.title,
            "products": product_stock_summary,
            "all_available": all(p["is_available"] for p in product_stock_summary)
            if product_stock_summary
            else False,
        }
