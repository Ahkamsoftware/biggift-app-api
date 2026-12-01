"""
Product Version Service

Service layer for managing product version history and snapshots.
"""

from datetime import datetime
from typing import Optional, List, Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, desc
from fastapi import HTTPException, status

from app.products.models import Product, ProductVersion


class ProductVersionService:
    """Service for managing product version history."""

    @staticmethod
    async def create_product_version(
        db: AsyncSession,
        product: Product,
        changed_by_id: int,
        change_reason: Optional[str] = None,
    ) -> ProductVersion:
        """
        Create a version snapshot of a product.

        Captures the current state of the product including all relationships.
        Automatically increments version number.
        """
        # Get the latest version number
        result = await db.execute(
            select(ProductVersion)
            .where(ProductVersion.product_id == product.id)
            .order_by(desc(ProductVersion.version))
            .limit(1)
        )
        latest_version = result.scalar_one_or_none()

        next_version = (latest_version.version + 1) if latest_version else 1

        # Create snapshot
        snapshot = {
            "id": product.id,
            "name": product.name,
            "sku": product.sku,
            "slug": product.slug,
            "description": product.description,
            "thumbnail_url": product.thumbnail_url,
            "status": (
                product.status.value
                if hasattr(product.status, "value")
                else str(product.status)
            ),
            "visibility": (
                product.visibility.value
                if hasattr(product.visibility, "value")
                else str(product.visibility)
            ),
            "base_price": str(product.base_price),
            "tax_rate": str(product.tax_rate),
            "is_customizable": product.is_customizable,
            "meta_title": product.meta_title,
            "meta_description": product.meta_description,
            "wizard_completeness": product.wizard_completeness,
            "vendor_id": product.vendor_id,
            "subcategory_id": product.subcategory_id,
            "created_at": (
                product.created_at.isoformat() if product.created_at else None
            ),
            "updated_at": (
                product.updated_at.isoformat() if product.updated_at else None
            ),
        }

        # Create version record
        version = ProductVersion(
            product_id=product.id,
            version=next_version,
            snapshot=snapshot,
            changed_by_id=changed_by_id,
            change_reason=change_reason,
        )

        db.add(version)
        await db.flush()

        return version

    @staticmethod
    async def get_product_versions(
        db: AsyncSession,
        product_id: int,
        limit: int = 50,
        offset: int = 0,
    ) -> List[ProductVersion]:
        """
        Get version history for a product.

        Returns versions in descending order (newest first).
        """
        result = await db.execute(
            select(ProductVersion)
            .where(ProductVersion.product_id == product_id)
            .order_by(desc(ProductVersion.version))
            .limit(limit)
            .offset(offset)
        )

        return list(result.scalars().all())

    @staticmethod
    async def get_version_by_number(
        db: AsyncSession,
        product_id: int,
        version_number: int,
    ) -> Optional[ProductVersion]:
        """Get a specific version by version number."""
        result = await db.execute(
            select(ProductVersion).where(
                and_(
                    ProductVersion.product_id == product_id,
                    ProductVersion.version == version_number,
                )
            )
        )

        return result.scalar_one_or_none()

    @staticmethod
    def compare_versions(
        version1: ProductVersion,
        version2: ProductVersion,
    ) -> Dict[str, Dict[str, Any]]:
        """
        Compare two product versions and return differences.

        Returns a dict of changed fields with old and new values.
        """
        if version1.product_id != version2.product_id:
            raise ValueError("Cannot compare versions from different products")

        differences = {}
        snapshot1 = version1.snapshot
        snapshot2 = version2.snapshot

        # Compare all fields
        all_keys = set(snapshot1.keys()) | set(snapshot2.keys())

        for key in all_keys:
            val1 = snapshot1.get(key)
            val2 = snapshot2.get(key)

            if val1 != val2:
                differences[key] = {
                    "old_value": val1,
                    "new_value": val2,
                    "changed_in_version": version2.version,
                }

        return differences
