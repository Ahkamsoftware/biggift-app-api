"""
Image Management Service

Production-grade service for managing product images.
Handles image deletion with Cloudinary cleanup and primary image reassignment.
"""

from typing import Optional, Tuple
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, update
from fastapi import HTTPException, status
import logging

from app.products.models import Product, ProductImage
from app.core.media_service import MediaUploadService

logger = logging.getLogger(__name__)


class ImageService:
    """
    Service layer for product image operations.
    
    Provides clean separation of concerns and handles complex image logic:
    - Cloudinary deletion with safe error handling
    - Primary image reassignment
    - Data consistency fixes
    """

    @staticmethod
    async def delete_image(
        db: AsyncSession,
        product_id: int,
        image_id: int
    ) -> Tuple[int, Optional[int]]:
        """
        Delete a product image with Cloudinary cleanup and primary reassignment.
        
        Args:
            db: Database session
            product_id: Product ID
            image_id: Image ID to delete
            
        Returns:
            Tuple of (deleted_image_id, new_primary_image_id or None)
            
        Raises:
            HTTPException 404: If product or image not found
            HTTPException 400: If image doesn't belong to product
            
        Algorithm:
            1. Validate product exists
            2. Fetch and validate image belongs to product
            3. Delete from Cloudinary (safe failure)
            4. If image was primary:
                - Find remaining images
                - Auto-fix multiple primaries if exists
                - Set first remaining image as primary
            5. Delete image from database
            6. Return deleted ID and new primary ID (if any)
        """
        # Step 1: Validate product exists
        result = await db.execute(
            select(Product).where(Product.id == product_id)
        )
        product = result.scalar_one_or_none()
        
        if not product:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Product {product_id} not found"
            )
        
        # Step 2: Fetch and validate image
        result = await db.execute(
            select(ProductImage).where(ProductImage.id == image_id)
        )
        image = result.scalar_one_or_none()
        
        if not image:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Image {image_id} not found"
            )
        
        # Validate image belongs to product
        if image.product_id != product_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Image {image_id} does not belong to product {product_id}"
            )
        
        # Step 3: Delete from Cloudinary (safe failure)
        if image.public_id:
            try:
                success = MediaUploadService.delete_image(image.public_id)
                if success:
                    logger.info(f"Successfully deleted image from Cloudinary: {image.public_id}")
                else:
                    logger.warning(f"Failed to delete image from Cloudinary: {image.public_id}")
            except Exception as e:
                logger.error(f"Error deleting image from Cloudinary: {str(e)}")
                # Continue with DB deletion even if Cloudinary fails
        else:
            logger.info(f"Image {image_id} has no public_id, skipping Cloudinary deletion")
        
        was_primary = image.is_primary_for_variant
        
        # Step 4: Handle primary image reassignment
        new_primary_id = None
        if was_primary:
            # Fetch remaining images (excluding the one being deleted)
            result = await db.execute(
                select(ProductImage)
                .where(
                    and_(
                        ProductImage.product_id == product_id,
                        ProductImage.id != image_id
                    )
                )
                .order_by(ProductImage.display_order)
            )
            remaining_images = result.scalars().all()
            
            if remaining_images:
                # Auto-fix: Ensure no multiple primaries exist
                # Set all to non-primary first
                await db.execute(
                    update(ProductImage)
                    .where(
                        and_(
                            ProductImage.product_id == product_id,
                            ProductImage.id != image_id
                        )
                    )
                    .values(is_primary_for_variant=False)
                )
                
                # Set first remaining image as primary
                first_image = remaining_images[0]
                first_image.is_primary_for_variant = True
                new_primary_id = first_image.id
                
                logger.info(
                    f"Reassigned primary image from {image_id} to {new_primary_id} "
                    f"for product {product_id}"
                )
        
        # Step 5: Delete image from database
        await db.delete(image)
        await db.commit()
        
        logger.info(f"Successfully deleted image {image_id} from product {product_id}")
        
        return (image_id, new_primary_id)

    @staticmethod
    async def ensure_single_primary(
        db: AsyncSession,
        product_id: int
    ) -> Optional[int]:
        """
        Data consistency fix: Ensure only one primary image exists.
        
        If multiple primary images found, keeps the first one (by display_order)
        and sets others to non-primary.
        
        Args:
            db: Database session
            product_id: Product ID
            
        Returns:
            ID of the primary image, or None if no images exist
        """
        result = await db.execute(
            select(ProductImage)
            .where(
                and_(
                    ProductImage.product_id == product_id,
                    ProductImage.is_primary_for_variant == True
                )
            )
            .order_by(ProductImage.display_order)
        )
        primary_images = result.scalars().all()
        
        if len(primary_images) == 0:
            # No primary image, set first available image as primary
            result = await db.execute(
                select(ProductImage)
                .where(ProductImage.product_id == product_id)
                .order_by(ProductImage.display_order)
                .limit(1)
            )
            first_image = result.scalar_one_or_none()
            
            if first_image:
                first_image.is_primary_for_variant = True
                await db.commit()
                logger.info(f"Set image {first_image.id} as primary for product {product_id}")
                return first_image.id
            
            return None
        
        elif len(primary_images) == 1:
            # Already consistent
            return primary_images[0].id
        
        else:
            # Multiple primary images found - fix data inconsistency
            logger.warning(
                f"Found {len(primary_images)} primary images for product {product_id}. "
                f"Fixing inconsistency..."
            )
            
            # Keep first one as primary
            primary_image = primary_images[0]
            
            # Set others to non-primary
            for img in primary_images[1:]:
                img.is_primary_for_variant = False
            
            await db.commit()
            
            logger.info(
                f"Fixed multiple primary images for product {product_id}. "
                f"Kept image {primary_image.id} as primary."
            )
            
            return primary_image.id

    @staticmethod
    async def get_image_count(
        db: AsyncSession,
        product_id: int
    ) -> int:
        """
        Get total image count for a product.
        
        Args:
            db: Database session
            product_id: Product ID
            
        Returns:
            Number of images
        """
        result = await db.execute(
            select(ProductImage)
            .where(ProductImage.product_id == product_id)
        )
        images = result.scalars().all()
        return len(images)

    # --- Colour tagging -----------------------------------------------------
    # product_images.color_variant_id references product_variants, while the
    # admin UI picks a Color option value. These translate between the two
    # via the colour name stored in the variant's attributes.

    @staticmethod
    async def variant_for_color_option(
        db: AsyncSession, product_id: int, option_value_id: Optional[int]
    ) -> Optional[int]:
        """First variant of the product whose colour matches the option value."""
        if not option_value_id:
            return None
        from sqlalchemy import func
        from app.products.models import ProductVariant
        from app.products.options_models import ProductOptionValue

        value = (
            await db.execute(
                select(ProductOptionValue.value).where(ProductOptionValue.id == option_value_id)
            )
        ).scalar_one_or_none()
        if not value:
            return None
        variant_id = (
            await db.execute(
                select(ProductVariant.id)
                .where(ProductVariant.product_id == product_id)
                .where(
                    func.lower(ProductVariant.attributes["color"].as_string())
                    == value.strip().lower()
                )
                .order_by(ProductVariant.id)
                .limit(1)
            )
        ).scalar_one_or_none()
        if variant_id is None:
            logger.warning(
                "No variant of product %s has colour %r; image left untagged", product_id, value
            )
        return variant_id

    @staticmethod
    async def color_options_for_variants(db: AsyncSession, variant_ids) -> dict:
        """Map variant id -> Color option value id (by colour name)."""
        ids = {v for v in variant_ids if v}
        if not ids:
            return {}
        from sqlalchemy import func
        from app.products.models import ProductVariant
        from app.products.options_models import ProductOption, ProductOptionValue

        rows = (
            await db.execute(
                select(ProductVariant.id, ProductVariant.attributes["color"].as_string()).where(
                    ProductVariant.id.in_(ids)
                )
            )
        ).all()
        names = {vid: (c or "").strip().lower() for vid, c in rows}
        opts = (
            await db.execute(
                select(ProductOptionValue.id, ProductOptionValue.value)
                .join(ProductOption, ProductOption.id == ProductOptionValue.option_id)
                .where(func.lower(ProductOption.name).in_(["color", "colour"]))
            )
        ).all()
        by_name = {v.strip().lower(): oid for oid, v in opts}
        return {vid: by_name.get(n) for vid, n in names.items() if by_name.get(n)}
