"""
Product Customization Service

Production-grade service for managing product customization settings and branding areas.
Handles validation, creation, and deletion of coordinate-based branding areas.
"""

from typing import List, Tuple
from decimal import Decimal
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, delete
from fastapi import HTTPException, status
import logging

from app.products.models import Product, ProductImage, ProductBrandingArea
from app.products.step_schemas import ProductBrandingAreaCreate

logger = logging.getLogger(__name__)


class CustomizationService:
    """
    Service layer for product customization operations.

    Provides clean separation of concerns for customization logic:
    - Validation of branding area data
    - Reference image verification
    - Creation/deletion of branding areas
    - Transaction management
    """

    @staticmethod
    async def validate_reference_images(
        db: AsyncSession,
        product_id: int,
        branding_areas: List[ProductBrandingAreaCreate],
    ) -> None:
        """
        Validate that all reference image IDs belong to the product.

        Args:
            db: Database session
            product_id: Product ID
            branding_areas: List of branding area configurations

        Raises:
            HTTPException 400: If any reference image doesn't belong to product
        """
        if not branding_areas:
            return

        # Get all unique reference image IDs
        reference_image_ids = set(area.reference_image_id for area in branding_areas)

        # Fetch all images belonging to the product
        result = await db.execute(
            select(ProductImage.id).where(
                and_(
                    ProductImage.product_id == product_id,
                    ProductImage.id.in_(reference_image_ids),
                )
            )
        )
        valid_image_ids = set(row[0] for row in result.fetchall())

        # Check for invalid image IDs
        invalid_ids = reference_image_ids - valid_image_ids
        if invalid_ids:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Reference image IDs {list(invalid_ids)} do not belong to product {product_id}",
            )

        logger.info(
            f"Validated {len(reference_image_ids)} reference images for product {product_id}"
        )

    @staticmethod
    async def configure_customization(
        db: AsyncSession,
        product: Product,
        is_customizable: bool,
        branding_areas: List[ProductBrandingAreaCreate],
    ) -> Tuple[bool, List[ProductBrandingArea]]:
        """
        Configure product customization settings.

        Args:
            db: Database session
            product: Product instance
            is_customizable: Whether product supports customization
            branding_areas: List of branding area configurations

        Returns:
            Tuple of (is_customizable, list of created branding areas)

        Raises:
            HTTPException 400: If validation fails

        Algorithm:
            1. Validate branding areas requirements
            2. If is_customizable=false: Remove all existing branding areas
            3. If is_customizable=true:
                - Validate at least one branding area exists
                - Validate reference images belong to product
                - Validate positive dimensions
                - Remove old branding areas
                - Create new branding areas
            4. Update product.is_customizable flag
        """
        # Rule: If not customizable, must not have branding areas
        if not is_customizable and branding_areas:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot define branding areas when is_customizable is False",
            )

        # Rule: If customizable, must have at least one branding area
        if is_customizable and not branding_areas:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="At least one branding area is required when is_customizable is True",
            )

        # Validate reference images
        if branding_areas:
            await CustomizationService.validate_reference_images(
                db, product.id, branding_areas
            )

        # Validate dimensions (must be positive)
        for area in branding_areas:
            if area.width <= 0 or area.height <= 0:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Invalid dimensions for branding area '{area.name}': width and height must be positive",
                )
            if area.customization_price < 0:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Invalid price for branding area '{area.name}': price cannot be negative",
                )

        # Remove existing branding areas
        await db.execute(
            delete(ProductBrandingArea).where(
                ProductBrandingArea.product_id == product.id
            )
        )
        logger.info(f"Removed existing branding areas for product {product.id}")

        # Create new branding areas (if customizable)
        created_areas = []
        if is_customizable and branding_areas:
            for area_data in branding_areas:
                branding_area = ProductBrandingArea(
                    product_id=product.id,
                    name=area_data.name,
                    reference_image_id=area_data.reference_image_id,
                    x_coordinate=area_data.x_coordinate,
                    y_coordinate=area_data.y_coordinate,
                    width=area_data.width,
                    height=area_data.height,
                    customization_price=area_data.customization_price,
                    corners=area_data.corners,
                    surface=area_data.surface,
                    curvature=area_data.curvature,
                    print_method=area_data.print_method,
                )
                db.add(branding_area)
                created_areas.append(branding_area)

            logger.info(
                f"Created {len(created_areas)} branding areas for product {product.id}"
            )

        # Update product flag
        product.is_customizable = is_customizable

        # Flush to get IDs for created areas
        await db.flush()

        return (is_customizable, created_areas)

    @staticmethod
    async def get_branding_areas(
        db: AsyncSession, product_id: int
    ) -> List[ProductBrandingArea]:
        """
        Get all branding areas for a product.

        Args:
            db: Database session
            product_id: Product ID

        Returns:
            List of ProductBrandingArea instances
        """
        result = await db.execute(
            select(ProductBrandingArea)
            .where(ProductBrandingArea.product_id == product_id)
            .order_by(ProductBrandingArea.id)
        )
        areas = result.scalars().all()

        logger.info(f"Retrieved {len(areas)} branding areas for product {product_id}")
        return list(areas)

    @staticmethod
    async def validate_for_publish(
        product: Product, branding_areas: List[ProductBrandingArea]
    ) -> Tuple[bool, List[str]]:
        """
        Validate customization settings for product publishing.

        Args:
            product: Product instance
            branding_areas: List of branding areas

        Returns:
            Tuple of (is_valid, list of error messages)
        """
        errors = []

        # If product is customizable, must have branding areas
        if product.is_customizable and not branding_areas:
            errors.append(
                "Product is marked as customizable but has no branding areas defined"
            )

        # If product has branding areas, must be marked as customizable
        if branding_areas and not product.is_customizable:
            errors.append(
                "Product has branding areas but is not marked as customizable"
            )

        is_valid = len(errors) == 0

        if not is_valid:
            logger.warning(
                f"Customization validation failed for product {product.id}: {errors}"
            )

        return (is_valid, errors)
