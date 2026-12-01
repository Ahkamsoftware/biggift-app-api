from app.products.models import Subcategory
from app.products.models import Category
from app.products.schemas import VariantCreate
from app.products.schemas import ProductUpdate
from app.products.schemas import ProductCreateRequest
from typing import List, Optional, cast
from fastapi import HTTPException, status, UploadFile
from datetime import datetime
from decimal import Decimal
from sqlalchemy import select, update, and_, func, CursorResult
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from app.core.pagination import PaginatedParams, paginate_query

from app.products.models import (
    Product,
    ProductVariant,
    ProductStock,
    UrlRedirect,
    ProductSpecs,
    ProductBrandingArea,
)
from app.products.enums import ProductStatus, ProductVisibility
from app.customizations.models import BrandingArea
from app.customizations.enums import ContentType, PriceImpactType
from app.core.quota_service import QuotaService, QuotaType
from app.audit.service import audit_service
from app.audit.enums import AuditAction, AuditEntity


class ProductAdminService:
    """
    Service for Admin-level catalog operations.
    Handles approvals, global adjustments, and platform product management.
    """

    @staticmethod
    async def get_pending_reviews(db: AsyncSession) -> List[Product]:
        """Fetch all products awaiting approval."""
        result = await db.execute(
            select(Product)
            .where(Product.status == ProductStatus.PENDING_REVIEW)
            .options(
                selectinload(Product.variants).selectinload(ProductVariant.stock_record),
                selectinload(Product.subcategory).selectinload(Subcategory.category),
                selectinload(Product.reviews),
                selectinload(Product.specs),
                selectinload(Product.branding_areas),
                selectinload(Product.images),
            )
        )
        return list(result.scalars().all())

    @staticmethod
    async def get_all_products(
        db: AsyncSession,
        params: PaginatedParams,
        status_filter: Optional[ProductStatus] = None,
        visibility_filter: Optional[ProductVisibility] = None,
        vendor_id_filter: Optional[int] = None,
    ) -> dict:
        """
        Fetch all products (admin view) with pagination and filters.
        Includes all statuses: DRAFT, PUBLISHED, etc.
        """
        query = select(Product)

        if status_filter:
            query = query.where(Product.status == status_filter)
        else:
            # By default exclude ARCHIVED
            query = query.where(Product.status != ProductStatus.ARCHIVED)

        # Filter by product visibility (PUBLIC vs VENDOR)
        if visibility_filter:
            query = query.where(Product.product_visibility == visibility_filter)

        # Filter by mapped vendor/brand store ID
        if vendor_id_filter:
            from app.vendors.models import VendorCuration
            query = query.join(
                VendorCuration, 
                VendorCuration.product_id == Product.id
            ).where(VendorCuration.vendor_id == vendor_id_filter)

        # Eager load everything needed for ProductRead
        query = query.options(
            selectinload(Product.variants).selectinload(ProductVariant.stock_record),
            selectinload(Product.subcategory).selectinload(Subcategory.category),
            selectinload(Product.reviews),
            selectinload(Product.specs),
            selectinload(Product.branding_areas),
            selectinload(Product.curations),
            selectinload(Product.images),
        )

        return await paginate_query(
            db=db,
            query=query,
            model=Product,
            params=params,
            search_fields=["name", "description", "sku"],
        )

    @staticmethod
    async def approve_product(db: AsyncSession, product_id: int, admin_id: int) -> bool:
        """
        Approve a vendor product for publication.
        """
        result = cast(
            CursorResult,
            await db.execute(
                update(Product)
                .where(
                    and_(
                        Product.id == product_id, Product.status == ProductStatus.PENDING_REVIEW
                    )
                )
                .values(status=ProductStatus.PUBLISHED, updated_at=func.now())
            ),
        )
        await db.commit()

        # AUDIT LOG
        if result.rowcount > 0:
            await audit_service.log_action(
                db,
                user_id=admin_id,
                action=AuditAction.APPROVE,
                entity_type=AuditEntity.PRODUCT,
                entity_id=str(product_id),
            )

        return result.rowcount > 0

    @staticmethod
    async def archive_product(db: AsyncSession, product_id: int) -> bool:
        """
        Permanently archive a product.
        Note: We never hard-delete products to maintain order history integrity.
        """
        result = cast(
            CursorResult,
            await db.execute(
                update(Product)
                .where(Product.id == product_id)
                .values(status=ProductStatus.ARCHIVED)
            ),
        )
        await db.commit()

        # AUDIT LOG (Note: admin_id not passed to this method, would need signature change or getting from context)
        # For now, we assume the caller handles it or we'd need to refactor.
        # But wait, approve_product has it. archive_product doesn't.
        # Let's check who calls archive_product.
        # ProductAdminService.delete_product calls it.
        return result.rowcount > 0

    @staticmethod
    async def adjust_stock_manually(
        db: AsyncSession,
        variant_id: int,
        new_quantity: int,
        admin_id: int,
        reason: Optional[str] = None,
    ) -> bool:
        """
        Manual stock adjustment by admin (Audited).
        """
        # 🚀 CONCURRENCY FIX: Use row-level locking
        stmt = (
            select(ProductStock)
            .where(ProductStock.variant_id == variant_id)
            .with_for_update()
        )
        res = await db.execute(stmt)
        stock = res.scalar_one_or_none()

        if not stock:
            return False

        old_quantity = stock.quantity
        stock.quantity = new_quantity
        stock.updated_at = func.now()

        # ⚡ AUDIT LOG
        await audit_service.log_action(
            db,
            user_id=admin_id,
            action=cast(AuditAction, "STOCK_ADJUST"),
            entity_type=AuditEntity.PRODUCT,
            entity_id=str(stock.variant_id),
            changes={
                "old_quantity": old_quantity,
                "new_quantity": new_quantity,
                "reason": reason,
            },
        )

        await db.commit()
        return True

    @staticmethod
    async def create_platform_product(
        db: AsyncSession,
        product_data: "ProductCreateRequest",
        current_user_id: int,
    ) -> Product:
        """
        Create a platform product (admin-created).

        Supports:
        - Wizard completeness tracking
        - Variant and stock creation
        - Specifications and branding areas
        - Dynamic options validation
        - Admin ownership tracking
        """
        from app.products.utils import (
            generate_sku,
            slugify,
            ensure_unique_slug,
            generate_variant_sku,
        )
        from app.products.models import ProductVariant, ProductStock, ProductSpecs
        from app.customizations.models import BrandingArea
        from app.products.enums import ProductStatus
        from app.products.options_service import ProductOptionsService

        # Validate variant attributes against subcategory options
        for variant_data in product_data.variants:
            if variant_data.attributes:
                await ProductOptionsService.validate_variant_attributes(
                    db, product_data.subcategory_id, variant_data.attributes
                )

        # Generate SKU (no longer vendor-specific)
        sku = await generate_sku(db, None)

        # Generate and ensure unique slug
        base_slug = slugify(product_data.name)
        slug = await ensure_unique_slug(db, base_slug)

        # Create product
        product = Product(
            created_by_admin_id=current_user_id,
            subcategory_id=product_data.subcategory_id,
            name=product_data.name,
            sku=sku,
            slug=slug,
            description=product_data.description,
            base_price=product_data.base_price,
            tax_rate=product_data.tax_rate,
            status=product_data.status,
            is_customizable=product_data.is_customizable,
            wizard_completeness=product_data.wizard_completeness,
            meta_title=product_data.name,  # Default to product name
            meta_description=(
                product_data.description[:160] if product_data.description else None
            ),
        )

        db.add(product)
        await db.flush()  # Get product.id

        # Create variants and stock
        for variant_data in product_data.variants:
            variant_sku = generate_variant_sku(sku, variant_data.attributes)

            variant = ProductVariant(
                product_id=product.id,
                sku=variant_sku,
                name=variant_data.name,
                price_offset=Decimal("0.00"),
                attributes=variant_data.attributes,
            )
            db.add(variant)
            await db.flush()  # Get variant.id

            # Create stock for variant
            if variant_data.stock:
                stock = ProductStock(
                    variant_id=variant.id,
                    quantity=variant_data.stock.quantity,
                    low_stock_threshold=10,
                    is_managed=True,
                )
                db.add(stock)

        # Create specifications (Step 2)
        if product_data.specifications:
            specs_dict = {spec.name: spec.value for spec in product_data.specifications}
            specs = ProductSpecs(
                product_id=product.id,
                specifications=specs_dict,
            )
            db.add(specs)

        # Create branding areas (Step 4)
        if product_data.branding_areas:
            for area_name in product_data.branding_areas:
                branding_area = BrandingArea(
                    product_id=product.id,
                    area_identifier=area_name.lower().replace(" ", "_"),
                    area_display_name=area_name,
                    area_description=f"Branding area: {area_name}",
                    allowed_content_type=ContentType.BOTH,
                    price_impact_type=PriceImpactType.FREE,
                )
                db.add(branding_area)

        await db.commit()

        from sqlalchemy.orm import joinedload

        # Reload product with variants and stock to avoid lazy-loading error during serialization
        result = await db.execute(
            select(Product)
            .where(Product.id == product.id)
            .options(
                joinedload(Product.variants).joinedload(ProductVariant.stock_record)
            )
        )
        product = result.unique().scalar_one()

        # Access relationship to ensure it's loaded in this session context
        _ = product.variants
        for v in product.variants:
            _ = v.stock

        return product

    @staticmethod
    async def update_product_slug(
        db: AsyncSession, product_id: int, new_slug: str
    ) -> bool:
        """
        Update a product's slug and create a 301 redirect from the old slug.
        """
        result = await db.execute(select(Product).where(Product.id == product_id))
        product = result.scalar_one_or_none()
        if not product:
            return False

        old_slug = product.slug
        if old_slug == new_slug:
            return True

        # Create Redirect
        old_path = f"/item/{old_slug}"
        new_path = f"/item/{new_slug}"

        redirect_check = await db.execute(
            select(UrlRedirect).where(UrlRedirect.old_path == old_path)
        )
        if not redirect_check.scalar_one_or_none():
            redirect = UrlRedirect(old_path=old_path, new_path=new_path)
            db.add(redirect)

        product.slug = new_slug
        await db.commit()
        return True

    @staticmethod
    async def discontinue_product(db: AsyncSession, product_id: int) -> bool:
        """
        Mark a product as DISCONTINUED and create a 301 redirect to its subcategory.
        """
        result = await db.execute(select(Product).where(Product.id == product_id))
        product = result.scalar_one_or_none()
        if not product:
            return False

        from app.products.models import Subcategory

        res_sub = await db.execute(
            select(Subcategory).where(Subcategory.id == product.subcategory_id)
        )
        subcategory = res_sub.scalar_one_or_none()

        old_path = f"/item/{product.slug}"
        new_path = (
            f"/category/{subcategory.slug}"
            if subcategory
            else f"/products/browse?subcategory_id={product.subcategory_id}"
        )

        redirect_check = await db.execute(
            select(UrlRedirect).where(UrlRedirect.old_path == old_path)
        )
        if not redirect_check.scalar_one_or_none():
            redirect = UrlRedirect(old_path=old_path, new_path=new_path)
            db.add(redirect)

        product.status = ProductStatus.DISCONTINUED
        await db.commit()
        return True

    @staticmethod
    async def update_wizard_step_1(
        db: AsyncSession, product_id: int, basic_data: dict, variant_options: List[dict]
    ) -> Product:
        """
        Step 1: Basic Details & Variants mapping.
        """
        result = await db.execute(select(Product).where(Product.id == product_id))
        product = result.scalar_one_or_none()
        if not product:
            raise HTTPException(status_code=404, detail="Product not found")

        # Update basic fields
        for key, value in basic_data.items():
            if hasattr(product, key):
                setattr(product, key, value)

        # Update completeness
        new_progress = dict(product.wizard_completeness)
        new_progress["step_1"] = True
        product.wizard_completeness = new_progress

        await db.commit()
        return product

    @staticmethod
    async def update_wizard_step_2(
        db: AsyncSession, product_id: int, specs_data: dict
    ) -> Product:
        """
        Step 2: Description & SQL Specifications.
        """
        result = await db.execute(select(Product).where(Product.id == product_id))
        product = result.scalar_one_or_none()
        if not product:
            raise HTTPException(status_code=404, detail="Product not found")

        # Upsert Specs
        spec_result = await db.execute(
            select(ProductSpecs).where(ProductSpecs.product_id == product_id)
        )
        specs = spec_result.scalar_one_or_none()

        if not specs:
            specs = ProductSpecs(product_id=product_id, **specs_data)
            db.add(specs)
        else:
            for key, value in specs_data.items():
                if hasattr(specs, key):
                    setattr(specs, key, value)

        # Update completeness
        new_progress = dict(product.wizard_completeness)
        new_progress["step_2"] = True
        product.wizard_completeness = new_progress

        await db.commit()
        return product

    @staticmethod
    async def update_wizard_step_3(
        db: AsyncSession, product_id: int, media_data: dict, mode: str = "random"
    ) -> Product:
        """
        Step 3: Media Management.
        """
        result = await db.execute(select(Product).where(Product.id == product_id))
        product = result.scalar_one_or_none()
        if not product:
            raise HTTPException(status_code=404, detail="Product not found")

        if mode == "color-based":
            # In a full implementation, we'd map media to variants based on color
            pass
        else:
            if "thumbnail_url" in media_data:
                product.thumbnail_url = media_data["thumbnail_url"]

        # Update completeness
        new_progress = dict(product.wizard_completeness)
        new_progress["step_3"] = True
        product.wizard_completeness = new_progress

        await db.commit()
        return product

    @staticmethod
    async def update_wizard_step_4(
        db: AsyncSession, product_id: int, branding_areas: List[dict]
    ) -> Product:
        """
        Step 4: Branding Area (Visual zones).
        """
        result = await db.execute(select(Product).where(Product.id == product_id))
        product = result.scalar_one_or_none()
        if not product:
            raise HTTPException(status_code=404, detail="Product not found")

        for area_data in branding_areas:
            new_area = BrandingArea(product_id=product_id, **area_data)
            db.add(new_area)

        # Update completeness
        new_progress = dict(product.wizard_completeness)
        new_progress["step_4"] = True
        product.wizard_completeness = new_progress

        await db.commit()
        return product

    @staticmethod
    async def publish_product_final(db: AsyncSession, product_id: int) -> Product:
        """
        Final publish action with completeness check.
        """
        result = await db.execute(select(Product).where(Product.id == product_id))
        product = result.scalar_one_or_none()
        if not product:
            raise HTTPException(status_code=404, detail="Product not found")

        # Completeness Check
        prog = product.wizard_completeness
        if not all(
            [
                prog.get("step_1"),
                prog.get("step_2"),
                prog.get("step_3"),
                prog.get("step_4"),
            ]
        ):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot publish. Product wizard is incomplete. All 4 sections must be finished.",
            )

        product.status = ProductStatus.PUBLISHED
        await db.commit()
        return product

    @staticmethod
    async def update_product(
        db: AsyncSession,
        product_id: int,
        update_data: "ProductUpdate",
    ) -> Product:
        """
        Update product details (Admin only).

        Allows partial updates to product fields.
        """
        from app.products.utils import slugify, ensure_unique_slug

        # Fetch product
        result = await db.execute(select(Product).where(Product.id == product_id))
        product = result.scalar_one_or_none()

        if not product:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Product not found"
            )

        # Update fields
        update_dict = update_data.model_dump(exclude_unset=True)

        # Handle slug update if name changed
        if "name" in update_dict and update_dict["name"] != product.name:
            new_slug = slugify(update_dict["name"])
            unique_slug = await ensure_unique_slug(db, new_slug, product_id)

            # Create redirect if slug changed
            if unique_slug != product.slug:
                from app.products.models import UrlRedirect

                redirect = UrlRedirect(
                    old_path=f"/item/{product.slug}",
                    new_path=f"/item/{unique_slug}",
                )
                db.add(redirect)
                update_dict["slug"] = unique_slug

        # Apply updates
        for key, value in update_dict.items():
            if hasattr(product, key):
                setattr(product, key, value)

        await db.commit()

        from sqlalchemy.orm import joinedload

        # Reload with variants and stock for serialization
        result = await db.execute(
            select(Product)
            .where(Product.id == product_id)
            .options(
                joinedload(Product.variants).joinedload(ProductVariant.stock_record)
            )
        )
        product = result.unique().scalar_one()

        # Access relationship to ensure it's loaded in this session context
        _ = product.variants
        for v in product.variants:
            _ = v.stock

        return product

    @staticmethod
    async def delete_product(
        db: AsyncSession,
        product_id: int,
    ) -> bool:
        """
        Delete product (Admin only).

        Soft delete by setting status to ARCHIVED.
        Hard delete is not recommended due to referential integrity.
        """
        result = await db.execute(select(Product).where(Product.id == product_id))
        product = result.scalar_one_or_none()

        if not product:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Product not found"
            )

        # Soft delete
        product.status = ProductStatus.ARCHIVED

        await db.commit()
        return True

    # --- Variant Management ---

    @staticmethod
    async def add_variant(
        db: AsyncSession,
        product_id: int,
        variant_data: "VariantCreate",
    ) -> ProductVariant:
        """Add a new variant to existing product."""
        from app.products.utils import generate_variant_sku

        # Verify product exists
        result = await db.execute(select(Product).where(Product.id == product_id))
        product = result.scalar_one_or_none()

        if not product:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Product not found"
            )

        # Generate variant SKU
        variant_sku = generate_variant_sku(product.sku, variant_data.attributes)

        # Create variant
        variant = ProductVariant(
            product_id=product_id,
            sku=variant_sku,
            name=variant_data.name,
            price_offset=Decimal("0.00"),
            attributes=variant_data.attributes,
        )
        db.add(variant)
        await db.flush()

        # Create stock
        if variant_data.stock:
            stock = ProductStock(
                variant_id=variant.id,
                quantity=variant_data.stock.quantity,
                low_stock_threshold=10,
                is_managed=True,
            )
            db.add(stock)

        await db.commit()

        from sqlalchemy.orm import joinedload

        # Reload with stock for serialization
        result = await db.execute(
            select(ProductVariant)
            .where(ProductVariant.id == variant.id)
            .options(joinedload(ProductVariant.stock_record))
        )
        variant = result.unique().scalar_one()

        # Access relationship to ensure it's loaded
        _ = variant.stock_record

        return variant

    @staticmethod
    async def update_variant(
        db: AsyncSession, variant_id: int, update_data: dict
    ) -> ProductVariant:
        """Update variant details."""
        result = await db.execute(
            select(ProductVariant).where(ProductVariant.id == variant_id)
        )
        variant = result.scalar_one_or_none()

        if not variant:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Variant not found"
            )

        # Update fields
        for key, value in update_data.items():
            if hasattr(variant, key) and value is not None:
                setattr(variant, key, value)

        await db.commit()

        from sqlalchemy.orm import joinedload

        # Reload with stock for serialization
        result = await db.execute(
            select(ProductVariant)
            .where(ProductVariant.id == variant_id)
            .options(joinedload(ProductVariant.stock_record))
        )
        variant = result.unique().scalar_one()

        # Access relationship to ensure it's loaded
        _ = variant.stock_record

        return variant

    @staticmethod
    async def delete_variant(db: AsyncSession, variant_id: int) -> bool:
        """Delete variant (hard delete). Stock will be cascade deleted."""
        result = await db.execute(
            select(ProductVariant).where(ProductVariant.id == variant_id)
        )
        variant = result.scalar_one_or_none()

        if not variant:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Variant not found"
            )

        await db.delete(variant)
        await db.commit()

        return True

    @staticmethod
    async def update_variant_stock(
        db: AsyncSession,
        variant_id: int,
        quantity: int,
        low_stock_threshold: Optional[int] = None,
    ) -> ProductStock:
        """Update variant stock quantity."""
        result = await db.execute(
            select(ProductStock).where(ProductStock.variant_id == variant_id)
        )
        stock = result.scalar_one_or_none()

        if not stock:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Stock record not found"
            )

        stock.quantity = quantity
        if low_stock_threshold is not None:
            stock.low_stock_threshold = low_stock_threshold

        await db.commit()
        await db.refresh(stock)

        return stock

    # --- Bulk Operations ---

    @staticmethod
    async def bulk_approve_products(
        db: AsyncSession, product_ids: list[int], admin_user_id: int
    ) -> dict:
        """Bulk approve multiple products."""
        result = await db.execute(
            select(Product).where(
                Product.id.in_(product_ids), Product.status == ProductStatus.PENDING_REVIEW
            )
        )
        products = result.scalars().all()

        approved_count = 0
        for product in products:
            product.status = ProductStatus.PUBLISHED
            approved_count += 1

        await db.commit()

        # AUDIT LOG
        if approved_count > 0:
            await audit_service.log_action(
                db,
                user_id=admin_user_id,
                action=AuditAction.APPROVE,
                entity_type=AuditEntity.PRODUCT,
                entity_id="bulk",
                changes={"product_ids": [p.id for p in products]},
            )

        return {
            "total_requested": len(product_ids),
            "approved": approved_count,
            "message": f"Successfully approved {approved_count} products",
        }

    @staticmethod
    async def bulk_archive_products(db: AsyncSession, product_ids: list[int]) -> dict:
        """Bulk archive multiple products."""
        result = await db.execute(select(Product).where(Product.id.in_(product_ids)))
        products = result.scalars().all()

        archived_count = 0
        for product in products:
            product.status = ProductStatus.ARCHIVED
            archived_count += 1

        await db.commit()

        return {
            "total_requested": len(product_ids),
            "archived": archived_count,
            "message": f"Successfully archived {archived_count} products",
        }

    @staticmethod
    async def bulk_update_stock(db: AsyncSession, updates: list[dict]) -> dict:
        """
        Bulk update stock for multiple variants.
        Format: [{"variant_id": 1, "quantity": 50}, ...]
        """
        updated_count = 0
        failed_ids = []

        for update in updates:
            variant_id = update.get("variant_id")
            quantity = update.get("quantity")

            if variant_id is None or quantity is None:
                continue

            result = await db.execute(
                select(ProductStock).where(ProductStock.variant_id == variant_id)
            )
            stock = result.scalar_one_or_none()

            if stock:
                stock.quantity = quantity
                updated_count += 1
            else:
                failed_ids.append(variant_id)

        await db.commit()

        return {
            "total_requested": len(updates),
            "updated": updated_count,
            "failed": len(failed_ids),
            "failed_variant_ids": failed_ids,
            "message": f"Successfully updated {updated_count} stock records",
        }

    # --- Category Management ---

    @staticmethod
    async def create_category(db: AsyncSession, category_data: dict) -> "Category":
        """Create new category."""
        from app.products.models import Category
        from app.products.utils import slugify

        # Generate slug
        slug = slugify(category_data["name"])

        # Check uniqueness
        result = await db.execute(select(Category).where(Category.slug == slug))
        existing = result.scalar_one_or_none()

        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Category with slug '{slug}' already exists",
            )

        category = Category(
            name=category_data["name"],
            slug=slug,
            description=category_data.get("description"),
            display_order=category_data.get("display_order", 0),
            is_active=category_data.get("is_active", True),
        )

        db.add(category)
        await db.commit()
        
        # Reload with subcategories to avoid lazy loading error during serialization
        return await ProductAdminService.get_category_by_id(db, category.id)

    @staticmethod
    async def update_category(
        db: AsyncSession, category_id: int, update_data: dict
    ) -> "Category":
        """Update category details."""
        from app.products.models import Category
        from app.products.utils import slugify

        result = await db.execute(select(Category).where(Category.id == category_id))
        category = result.scalar_one_or_none()

        if not category:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Category not found"
            )

        # Handle slug update if name changed
        if "name" in update_data and update_data["name"]:
            new_slug = slugify(update_data["name"])
            # Check uniqueness
            slug_check = await db.execute(
                select(Category).where(
                    Category.slug == new_slug, Category.id != category_id
                )
            )
            if slug_check.scalar_one_or_none():
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Category with slug '{new_slug}' already exists",
                )
            update_data["slug"] = new_slug

        for key, value in update_data.items():
            if hasattr(category, key) and value is not None:
                setattr(category, key, value)

        await db.commit()
        
        # Reload with subcategories to avoid lazy loading error during serialization
        return await ProductAdminService.get_category_by_id(db, category_id)

    @staticmethod
    async def delete_category(db: AsyncSession, category_id: int) -> bool:
        """Delete category (soft delete by setting is_active=False)."""
        from app.products.models import Category

        result = await db.execute(select(Category).where(Category.id == category_id))
        category = result.scalar_one_or_none()

        if not category:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Category not found"
            )

        # Soft delete
        category.is_active = False

        await db.commit()
        return True

    @staticmethod
    async def create_subcategory(
        db: AsyncSession, subcategory_data: dict
    ) -> "Subcategory":
        """Create new subcategory."""
        from app.products.models import Subcategory, Category
        from app.products.utils import slugify

        # Verify parent category exists
        result = await db.execute(
            select(Category).where(Category.id == subcategory_data["category_id"])
        )
        if not result.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Parent category not found",
            )

        # Generate slug
        slug = slugify(subcategory_data["name"])

        # Check uniqueness
        result = await db.execute(select(Subcategory).where(Subcategory.slug == slug))
        if result.scalar_one_or_none():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Subcategory with slug '{slug}' already exists",
            )

        subcategory = Subcategory(
            category_id=subcategory_data["category_id"],
            name=subcategory_data["name"],
            slug=slug,
            description=subcategory_data.get("description"),
            display_order=subcategory_data.get("display_order", 0),
            is_active=subcategory_data.get("is_active", True),
        )

        db.add(subcategory)
        await db.commit()
        
        # Reload with category to avoid lazy loading error during serialization
        return await ProductAdminService.get_subcategory_by_id(db, subcategory.id)

    @staticmethod
    async def update_subcategory(
        db: AsyncSession, subcategory_id: int, update_data: dict
    ) -> "Subcategory":
        """Update subcategory details."""
        from app.products.models import Subcategory
        from app.products.utils import slugify

        result = await db.execute(
            select(Subcategory).where(Subcategory.id == subcategory_id)
        )
        subcategory = result.scalar_one_or_none()

        if not subcategory:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Subcategory not found"
            )

        # Handle slug update if name changed
        if "name" in update_data and update_data["name"]:
            new_slug = slugify(update_data["name"])
            slug_check = await db.execute(
                select(Subcategory).where(
                    Subcategory.slug == new_slug, Subcategory.id != subcategory_id
                )
            )
            if slug_check.scalar_one_or_none():
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Subcategory with slug '{new_slug}' already exists",
                )
            update_data["slug"] = new_slug

        for key, value in update_data.items():
            if hasattr(subcategory, key) and value is not None:
                setattr(subcategory, key, value)

        await db.commit()
        
        # Reload with category to avoid lazy loading error during serialization
        return await ProductAdminService.get_subcategory_by_id(db, subcategory_id)

    @staticmethod
    async def delete_subcategory(db: AsyncSession, subcategory_id: int) -> bool:
        """Delete subcategory (soft delete)."""
        from app.products.models import Subcategory

        result = await db.execute(
            select(Subcategory).where(Subcategory.id == subcategory_id)
        )
        subcategory = result.scalar_one_or_none()

        if not subcategory:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Subcategory not found"
            )

        subcategory.is_active = False

        await db.commit()
        return True

    @staticmethod
    async def get_all_categories(db: AsyncSession) -> List["Category"]:
        """Fetch all categories with subcategories eagerly loaded."""
        from app.products.models import Category
        
        result = await db.execute(
            select(Category)
            .options(selectinload(Category.subcategories))
            .order_by(Category.display_order.asc(), Category.name.asc())
        )
        return list(result.scalars().all())

    @staticmethod
    async def get_category_by_id(db: AsyncSession, category_id: int) -> "Category":
        """Fetch single category by ID."""
        from app.products.models import Category
        
        result = await db.execute(
            select(Category)
            .where(Category.id == category_id)
            .options(selectinload(Category.subcategories))
        )
        category = result.scalar_one_or_none()
        if not category:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Category not found"
            )
        return category

    @staticmethod
    async def get_all_subcategories(db: AsyncSession) -> List["Subcategory"]:
        """Fetch all subcategories."""
        from app.products.models import Subcategory
        
        result = await db.execute(
            select(Subcategory)
            .options(selectinload(Subcategory.category))
            .order_by(Subcategory.display_order.asc(), Subcategory.name.asc())
        )
        return list(result.scalars().all())

    @staticmethod
    async def get_subcategory_by_id(db: AsyncSession, subcategory_id: int) -> "Subcategory":
        """Fetch single subcategory by ID."""
        from app.products.models import Subcategory
        
        result = await db.execute(
            select(Subcategory)
            .where(Subcategory.id == subcategory_id)
            .options(selectinload(Subcategory.category))
        )
        subcategory = result.scalar_one_or_none()
        if not subcategory:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Subcategory not found"
            )
        return subcategory

    @staticmethod
    async def update_category_image(
        db: AsyncSession,
        category_id: int,
        image_file: UploadFile,
        admin_id: int,
    ) -> Category:
        """
        Upload and update category image.
        
        Handles:
        - Fetching category
        - Deleting old image from Cloudinary (if exists)
        - Uploading new image
        - Updating database fields
        - Audit logging
        """
        from app.core.media_service import MediaUploadService
        from app.audit.service import audit_service
        from app.audit.enums import AuditAction, AuditEntity
        from sqlalchemy import func

        # 1. Fetch category (validates existance)
        category = await ProductAdminService.get_category_by_id(db, category_id)

        # 2. Delete old image if exists
        if hasattr(category, "image_public_id") and category.image_public_id:
            MediaUploadService.delete_image(category.image_public_id)

        # 3. Upload new image
        upload_result = await MediaUploadService.upload_category_image(image_file, category_id)

        # 4. Record changes for auditing
        changes = {
            "old_image_url": getattr(category, "image_url", None),
            "new_image_url": upload_result["url"],
        }

        # 5. Update category in DB
        category.image_url = upload_result["url"]
        category.image_public_id = upload_result["public_id"]
        category.updated_at = func.now()

        await db.commit()
        
        # 6. Log audit action
        await audit_service.log_action(
            db,
            user_id=admin_id,
            action=AuditAction.UPDATE,
            entity_type=AuditEntity.CATEGORY,
            entity_id=str(category_id),
            changes=changes
        )

        # 7. Reload with relationships for response serialization
        return await ProductAdminService.get_category_by_id(db, category_id)
