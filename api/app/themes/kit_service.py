"""
Kit Snapshot Service

Handles creation of order-time snapshots (kits) from themes.
Implements price freezing and product data snapshotting.
"""

from decimal import Decimal
from typing import Any, Dict, List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from datetime import datetime

from app.themes.models import Theme, ThemeProduct, Kit, KitItem
from app.themes.enums import KitStatus
from app.products.models import Product, ProductVariant
from app.orders.models import Order
from app.themes.pricing_service import ThemePricingService


class KitSnapshotService:
    """
    Service for creating immutable kit snapshots from themes.

    Rules:
    - Kits are created at order time
    - Product prices are frozen at snapshot time
    - Product data is denormalized for immutability
    - Customization requirements are tracked per product
    """

    @staticmethod
    async def create_kit_from_theme(
        db: AsyncSession,
        theme: Theme,
        order: Order,
        theme_discount: Decimal = Decimal("0.00"),
    ) -> Kit:
        """
        Create a kit snapshot from a theme.

        Args:
            db: Database session
            theme: Theme to snapshot
            order: Order to attach kit to
            theme_discount: Optional theme-level discount

        Returns:
            Created Kit instance

        Raises:
            ValueError: If theme is not orderable
        """
        # Validate theme is orderable
        if theme.status != "PUBLISHED":
            raise ValueError(f"Theme {theme.id} is not published")

        # Calculate theme price
        pricing_service = ThemePricingService()
        price_breakdown = await pricing_service.calculate_theme_price(
            db, theme, include_tax=True
        )

        # Apply discount if provided
        if theme_discount > 0:
            price_breakdown = pricing_service.apply_theme_discount(
                price_breakdown, theme_discount
            )

        # Create kit
        kit = Kit(
            order_id=order.id,
            theme_id=theme.id,
            theme_version=theme.version,
            theme_title=theme.title,
            theme_description=theme.description,
            subtotal=price_breakdown["subtotal"],
            theme_discount=theme_discount,
            tax_amount=price_breakdown["tax_amount"],
            total=price_breakdown.get("total_after_discount", price_breakdown["total"]),
            status=KitStatus.PENDING,
            requires_customization=False,  # Will be updated based on products
            customization_approved_count=0,
            customization_rejected_count=0,
        )

        db.add(kit)
        await db.flush()  # Get kit.id

        # Create kit items
        stmt = (
            select(ThemeProduct)
            .where(ThemeProduct.theme_id == theme.id)
            .where(ThemeProduct.is_excluded == False)
            .order_by(ThemeProduct.display_order)
        )
        result = await db.execute(stmt)
        theme_products = result.scalars().all()

        requires_customization = False

        for idx, theme_product in enumerate(theme_products):
            stmt = select(Product).where(Product.id == theme_product.product_id)
            result = await db.execute(stmt)
            product = result.scalar_one_or_none()

            if not product:
                continue

            # Check if product requires customization
            product_requires_customization = product.customization_type != "NONE"
            if product_requires_customization:
                requires_customization = True

            # Get product price and tax
            product_price = product.base_price
            product_tax_rate = product.gst_rate or Decimal("0.00")
            product_tax = (product_price * product_tax_rate) / Decimal("100")
            product_total = product_price + product_tax

            # Create kit item
            kit_item = KitItem(
                kit_id=kit.id,
                product_id=product.id,
                variant_id=None,  # TODO: Handle variants
                product_name=product.name,
                product_sku=product.sku,
                variant_name=None,
                unit_price=product_price,
                tax_rate=product_tax_rate,
                tax_amount=product_tax,
                total=product_total,
                requires_customization=product_requires_customization,
                customization_id=None,  # Will be set when customization is created
                customization_status=None,
                display_order=idx,
            )

            db.add(kit_item)

        # Update kit customization flag
        kit.requires_customization = requires_customization
        if requires_customization:
            kit.status = KitStatus.CUSTOMIZATION_PENDING

        await db.commit()
        await db.refresh(kit)

        return kit

    @staticmethod
    async def get_kit_price_breakdown(db: AsyncSession, kit: Kit) -> Dict[str, Any]:
        """
        Get detailed price breakdown for a kit.

        Args:
            db: Database session
            kit: Kit to get breakdown for

        Returns:
            Dict with price breakdown
        """
        stmt = (
            select(KitItem)
            .where(KitItem.kit_id == kit.id)
            .order_by(KitItem.display_order)
        )
        result = await db.execute(stmt)
        kit_items = list(result.scalars().all())

        items_breakdown = []
        for item in kit_items:
            items_breakdown.append(
                {
                    "product_id": item.product_id,
                    "product_name": item.product_name,
                    "product_sku": item.product_sku,
                    "unit_price": item.unit_price,
                    "tax_rate": item.tax_rate,
                    "tax_amount": item.tax_amount,
                    "total": item.total,
                    "requires_customization": item.requires_customization,
                    "customization_status": item.customization_status,
                }
            )

        return {
            "kit_id": kit.id,
            "theme_title": kit.theme_title,
            "subtotal": kit.subtotal,
            "theme_discount": kit.theme_discount,
            "tax_amount": kit.tax_amount,
            "total": kit.total,
            "items": items_breakdown,
            "item_count": len(items_breakdown),
        }

    @staticmethod
    async def update_kit_customization_status(db: AsyncSession, kit: Kit) -> Kit:
        """
        Update kit status based on customization approvals.

        Rules:
        - If any customization is rejected, kit is rejected
        - If all customizations are approved, kit is approved
        - Otherwise, kit is pending

        Args:
            db: Database session
            kit: Kit to update

        Returns:
            Updated Kit instance
        """
        if not kit.requires_customization:
            kit.status = KitStatus.READY_FOR_FULFILLMENT
            await db.commit()
            return kit

        # Get all kit items that require customization
        stmt = (
            select(KitItem)
            .where(KitItem.kit_id == kit.id)
            .where(KitItem.requires_customization == True)
        )
        result = await db.execute(stmt)
        customizable_items = list(result.scalars().all())

        approved_count = 0
        rejected_count = 0
        pending_count = 0

        for item in customizable_items:
            if item.customization_status == "APPROVED":
                approved_count += 1
            elif item.customization_status == "REJECTED":
                rejected_count += 1
            else:
                pending_count += 1

        # Update kit counts
        kit.customization_approved_count = approved_count
        kit.customization_rejected_count = rejected_count

        # Update kit status
        if rejected_count > 0:
            kit.status = KitStatus.CUSTOMIZATION_REJECTED
        elif pending_count == 0 and approved_count == len(customizable_items):
            kit.status = KitStatus.CUSTOMIZATION_APPROVED
            # TODO: Trigger next workflow step (ready for fulfillment)
        else:
            kit.status = KitStatus.CUSTOMIZATION_PENDING

        await db.commit()
        await db.refresh(kit)

        return kit
