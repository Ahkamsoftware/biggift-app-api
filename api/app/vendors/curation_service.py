from typing import List, Optional, cast
from sqlalchemy import select, delete, CursorResult
from sqlalchemy.ext.asyncio import AsyncSession
from app.vendors.models import VendorCuration
from app.products.models import Product


class CurationService:
    @staticmethod
    async def curate_products(
        db: AsyncSession, vendor_id: int, product_ids: List[int], created_by_id: int
    ) -> List[VendorCuration]:
        """
        Add multiple products to vendor curation.

        SECURITY FIX:
        1. Validates that all products exist.
        2. Validates that all products are in PUBLISHED status.
        """
        from app.products.enums import ProductStatus

        # 1. Fetch products to validate status
        stmt = select(Product).where(Product.id.in_(product_ids))
        result = await db.execute(stmt)
        products = result.scalars().all()

        # Check if all IDs were found
        found_ids = {p.id for p in products}
        missing_ids = set(product_ids) - found_ids
        if missing_ids:
            raise ValueError(
                f"The following product IDs do not exist: {list(missing_ids)}"
            )

        # Validate status
        for product in products:
            if product.status != ProductStatus.PUBLISHED:
                raise ValueError(
                    f"Product '{product.name}' (ID: {product.id}) cannot be curated "
                    f"because its status is {product.status}. Only PUBLISHED products can be curated."
                )

        # 2. Add curations (handling potential duplicates via session state or just adding)
        # Note: Database has unique constraint, so commit will fail on duplicates.
        # But we can check existing ones first to be cleaner.
        existing_stmt = select(VendorCuration.product_id).where(
            VendorCuration.vendor_id == vendor_id,
            VendorCuration.product_id.in_(product_ids),
        )
        existing_res = await db.execute(existing_stmt)
        existing_ids = set(existing_res.scalars().all())

        curations = []
        for pid in product_ids:
            if pid in existing_ids:
                continue

            curation = VendorCuration(
                vendor_id=vendor_id, product_id=pid, created_by_id=created_by_id
            )
            db.add(curation)
            curations.append(curation)

        await db.commit()
        return curations

    @staticmethod
    async def remove_curation(
        db: AsyncSession, vendor_id: int, product_id: int
    ) -> bool:
        """Remove a product from vendor curation."""
        stmt = delete(VendorCuration).where(
            VendorCuration.vendor_id == vendor_id,
            VendorCuration.product_id == product_id,
        )
        result = cast(CursorResult, await db.execute(stmt))
        await db.commit()
        return result.rowcount > 0

    @staticmethod
    async def get_curated_products(db: AsyncSession, vendor_id: int) -> List[Product]:
        """Get all curated products for a vendor."""
        stmt = (
            select(Product)
            .join(VendorCuration, Product.id == VendorCuration.product_id)
            .where(VendorCuration.vendor_id == vendor_id)
        )
        result = await db.execute(stmt)
        return list(result.scalars().all())


curation_service = CurationService()
