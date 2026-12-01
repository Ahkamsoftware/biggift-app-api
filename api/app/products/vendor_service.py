"""
DEPRECATED: ProductVendorService

This service is deprecated as product management has been migrated to admin-only.
Vendors no longer create or manage products directly.

All product creation and management should now use ProductAdminService.

This file is retained for backward compatibility but will be removed in a future version.
"""

from typing import List, Optional, cast
from sqlalchemy import select, and_, update, CursorResult
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.products.models import Product, ProductVariant
from app.products.enums import ProductStatus, VisibilityType
from app.core.quota_service import QuotaService, QuotaType
from app.products.schemas import ProductCreateRequest
from app.products.utils import generate_sku, slugify, ensure_unique_slug


class ProductVendorService:
    """
    Service for Vendor-level catalog operations.
    Allows vendors to manage their own products before submission for review.
    """

    @staticmethod
    async def get_vendor_inventory(
        db: AsyncSession,
        vendor_id: int,
        category_id: Optional[int] = None,
        subcategory_id: Optional[int] = None,
    ) -> List[Product]:
        """
        Fetch products owned by the vendor, with optional category filtering.
        """
        query = (
            select(Product)
            .where(Product.vendor_id == vendor_id)
            .options(selectinload(Product.variants).selectinload(ProductVariant.stock_record))
        )

        if category_id:
            query = query.where(Product.category_id == category_id)
        if subcategory_id:
            query = query.where(Product.subcategory_id == subcategory_id)

        result = await db.execute(query)
        return list(result.scalars().all())

    @staticmethod
    async def create_vendor_draft(
        db: AsyncSession, vendor_id: int, product_data: ProductCreateRequest
    ) -> Product:
        """
        Create a product draft for the vendor.
        Enforces subscription quotas.
        """
        # 1. Quota Check
        quota_service = QuotaService(db)
        await quota_service.check_quota(vendor_id, QuotaType.MAX_PRODUCTS)

        # 2. Force vendor_id and DRAFT status
        product_data.vendor_id = vendor_id
        product_data.status = ProductStatus.DRAFT

        # 3. Use Admin service logic but constrained to vendor context
        from app.products.admin_service import ProductAdminService

        # We reuse the logic for SKU, slug, and child records
        # Note: In a real refactor, create_platform_product should be more modular
        return await ProductAdminService.create_platform_product(
            db, product_data, current_user_id=0  # Vendor self-service
        )

    @staticmethod
    async def submit_for_review(
        db: AsyncSession, product_id: int, vendor_id: int
    ) -> bool:
        """
        Move a vendor product from DRAFT to REVIEW status.
        Once in REVIEW, the vendor can no longer edit the product.
        """
        result = cast(
            CursorResult,
            await db.execute(
                update(Product)
                .where(
                    and_(
                        Product.id == product_id,
                        Product.vendor_id == vendor_id,
                        Product.status == ProductStatus.DRAFT,
                    )
                )
                .values(status=ProductStatus.PENDING_REVIEW)
            ),
        )
        await db.commit()
        return result.rowcount > 0

    @staticmethod
    async def unpublish_product(
        db: AsyncSession, product_id: int, vendor_id: int
    ) -> bool:
        """
        Temporarily hide a product from the catalog.
        """
        result = cast(
            CursorResult,
            await db.execute(
                update(Product)
                .where(
                    and_(
                        Product.id == product_id,
                        Product.vendor_id == vendor_id,
                        Product.status == ProductStatus.PUBLISHED,
                    )
                )
                .values(status=ProductStatus.UNPUBLISHED)
            ),
        )
        await db.commit()
        return result.rowcount > 0

    @staticmethod
    async def update_draft_details(
        db: AsyncSession, product_id: int, vendor_id: int, update_data: dict
    ) -> bool:
        """
        Update product details. Only allowed for DRAFT or UNPUBLISHED items.
        """
        result = cast(
            CursorResult,
            await db.execute(
                update(Product)
                .where(
                    and_(
                        Product.id == product_id,
                        Product.vendor_id == vendor_id,
                        Product.status.in_(
                            [ProductStatus.DRAFT, ProductStatus.UNPUBLISHED]
                        ),
                    )
                )
                .values(**update_data)
            ),
        )
        await db.commit()
        return result.rowcount > 0
