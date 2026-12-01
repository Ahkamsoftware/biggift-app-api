"""
Theme Pricing Calculator Service

Handles derived pricing calculations for themes.
CRITICAL: Theme prices are ALWAYS derived, never stored.
"""

from decimal import Decimal
from typing import List, Dict, Optional, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.themes.models import Theme, ThemeProduct
from app.products.models import Product, ProductVariant


class ThemePricingService:
    """
    Service for calculating theme prices.

    Rules:
    - Theme price = SUM(product prices)
    - Theme-level discounts are applied separately
    - Tax is calculated per product
    - Prices are always calculated server-side
    """

    @staticmethod
    async def calculate_theme_price(
        db: AsyncSession, theme: Theme, include_tax: bool = True
    ) -> Dict[str, Any]:
        """
        Calculate derived price for a theme.

        Args:
            db: Database session
            theme: Theme to calculate price for
            include_tax: Whether to include tax in calculations

        Returns:
            Dict with price breakdown:
            {
                "subtotal": Decimal,
                "tax_amount": Decimal,
                "total": Decimal,
                "product_count": int,
                "products": List[Dict]  # Per-product breakdown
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
                .options(selectinload(ThemeProduct.product))
                .order_by(ThemeProduct.display_order)
            )
            result = await db.execute(stmt)
            theme_products = result.scalars().all()
        else:
            # Filter in-memory if already loaded
            theme_products = [
                tp for tp in theme_products
                if not tp.is_excluded
            ]

        if not theme_products:
            return {
                "subtotal": Decimal("0.00"),
                "tax_amount": Decimal("0.00"),
                "total": Decimal("0.00"),
                "product_count": 0,
                "products": [],
            }

        # Calculate per-product prices
        product_breakdown = []
        subtotal = Decimal("0.00")
        tax_amount = Decimal("0.00")

        for theme_product in theme_products:
            product = theme_product.product

            if not product:
                continue

            # Get product price (base_price or variant price)
            product_price = product.base_price
            product_tax_rate = product.tax_rate or Decimal("0.00")

            # Calculate tax
            product_tax = Decimal("0.00")
            if include_tax:
                product_tax = (product_price * product_tax_rate) / Decimal("100")

            product_total = product_price + product_tax

            # Add to totals
            subtotal += product_price
            tax_amount += product_tax

            # Add to breakdown
            product_breakdown.append(
                {
                    "product_id": product.id,
                    "product_name": product.name,
                    "product_sku": product.sku,
                    "unit_price": product_price,
                    "tax_rate": product_tax_rate,
                    "tax_amount": product_tax,
                    "total": product_total,
                }
            )

        total = subtotal + tax_amount

        return {
            "subtotal": subtotal,
            "tax_amount": tax_amount,
            "total": total,
            "product_count": len(product_breakdown),
            "products": product_breakdown,
        }

    @staticmethod
    def apply_theme_discount(
        price_breakdown: Dict[str, Decimal], discount_amount: Decimal
    ) -> Dict[str, Decimal]:
        """
        Apply theme-level discount to price breakdown.

        Args:
            price_breakdown: Original price breakdown
            discount_amount: Discount amount to apply

        Returns:
            Updated price breakdown with discount applied
        """
        # Ensure discount doesn't exceed total
        max_discount = price_breakdown["subtotal"]
        actual_discount = min(discount_amount, max_discount)

        # Calculate new total
        new_subtotal = price_breakdown["subtotal"] - actual_discount
        new_total = new_subtotal + price_breakdown["tax_amount"]

        return {
            **price_breakdown,
            "discount_amount": actual_discount,
            "subtotal_after_discount": new_subtotal,
            "total_after_discount": new_total,
        }

    @staticmethod
    async def check_price_validity(db: AsyncSession, theme: Theme) -> Dict[str, Any]:
        """
        Check if theme price is valid (all products available and priced).

        Args:
            db: Database session
            theme: Theme to check

        Returns:
            Dict with validity status:
            {
                "is_valid": bool,
                "errors": List[str],
                "warnings": List[str]
            }
        """
        errors = []
        warnings = []

        # Get all products in theme
        stmt = (
            select(ThemeProduct)
            .where(ThemeProduct.theme_id == theme.id)
            .where(ThemeProduct.is_excluded == False)
        )
        result = await db.execute(stmt)
        theme_products = result.scalars().all()

        if not theme_products:
            errors.append("Theme has no products")

        for theme_product in theme_products:
            stmt = select(Product).where(Product.id == theme_product.product_id)
            result = await db.execute(stmt)
            product = result.scalar_one_or_none()

            if not product:
                errors.append(f"Product ID {theme_product.product_id} not found")
                continue

            if product.status != "PUBLISHED":
                errors.append(f"Product '{product.name}' is not published")

            if product.base_price <= 0:
                errors.append(
                    f"Product '{product.name}' has invalid price: {product.base_price}"
                )


        return {"is_valid": len(errors) == 0, "errors": errors, "warnings": warnings}
