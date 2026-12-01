"""
Step-4 Customization Validation & Deletion Service

Provides comprehensive validation for product customization settings and handles
safe deletion of customization data with transaction safety.

Key Responsibilities:
- Validate product customization configuration (12 validation rules)
- Delete entire customization (all branding areas)
- Delete specific branding areas with auto-disable logic
- Enforce business rules (published products cannot have customization modified)
"""

from typing import Optional, List, Dict, Any
from decimal import Decimal
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import delete, and_
from fastapi import HTTPException, status

from app.products.models import Product, ProductBrandingArea, ProductImage
from app.products.enums import ProductStatus


class ValidationError:
    """Structured validation error with code and message"""

    def __init__(self, field: str, code: str, message: str):
        self.field = field
        self.code = code
        self.message = message

    def to_dict(self) -> Dict[str, str]:
        return {"field": self.field, "code": self.code, "message": self.message}


class ValidationResult:
    """Result of customization validation with errors list"""

    def __init__(self, is_valid: bool, errors: Optional[List[ValidationError]] = None):
        self.is_valid = is_valid
        self.errors = errors or []

    def to_dict(self) -> Dict[str, Any]:
        return {
            "is_valid": self.is_valid,
            "errors": [
                {"field": err.field, "code": err.code, "message": err.message}
                for err in self.errors
            ],
        }


class CustomizationValidatorService:
    """
    Service for validating and deleting product customization settings.

    Implements 12 validation rules from architecture specification:
    1. Product exists
    2. Product is ACTIVE
    3. Product has has_customization=True
    4. Product has at least one branding area
    5. Each area has non-empty name
    6. Each area has price > 0
    7. Each area has valid coordinates (x, y >= 0)
    8. Each area has width, height > 0
    9. Each area has reference_image_id
    10. Reference image exists in ProductImage
    11. Reference image belongs to same product
    12. (Reserved for future: image status check)
    """

    def __init__(self, db: AsyncSession):
        self.db = db

    async def validate_step4_customization(self, product_id: int) -> ValidationResult:
        """
        Comprehensive validation of product customization settings.

        Args:
            product_id: ID of product to validate

        Returns:
            ValidationResult with is_valid flag and list of errors

        Validates all 12 rules and returns structured error list if validation fails.
        """
        errors = []

        # Rule 1: Product must exist
        stmt = select(Product).where(Product.id == product_id)
        result = await self.db.execute(stmt)
        product = result.scalar_one_or_none()

        if not product:
            errors.append(
                ValidationError(
                    field="product_id",
                    code="PRODUCT_NOT_FOUND",
                    message=f"Product with ID {product_id} does not exist",
                )
            )
            return ValidationResult(is_valid=False, errors=errors)

        # Rule 2: Product must be in an active state (not archived or discontinued)
        if product.status in [ProductStatus.ARCHIVED, ProductStatus.DISCONTINUED]:
            errors.append(
                ValidationError(
                    field="product.status",
                    code="PRODUCT_NOT_ACTIVE",
                    message=f"Product status is {product.status.value}, cannot validate customization for archived or discontinued products",
                )
            )

        # Rule 3: Product must have is_customizable=True
        if not product.is_customizable:
            errors.append(
                ValidationError(
                    field="product.is_customizable",
                    code="CUSTOMIZATION_DISABLED",
                    message="Product is_customizable flag is False, cannot validate customization",
                )
            )

        # Rule 4: Product must have at least one branding area
        stmt = select(ProductBrandingArea).where(
            ProductBrandingArea.product_id == product_id
        )
        result = await self.db.execute(stmt)
        branding_areas = result.scalars().all()

        if not branding_areas:
            errors.append(
                ValidationError(
                    field="branding_areas",
                    code="NO_BRANDING_AREAS",
                    message="Product must have at least one branding area when is_customizable=True",
                )
            )
            # Cannot continue validation without branding areas
            return ValidationResult(is_valid=len(errors) == 0, errors=errors)

        # Validate each branding area (Rules 5-12)
        for idx, area in enumerate(branding_areas):
            area_prefix = f"branding_areas[{idx}]"

            # Rule 5: Non-empty name
            if not area.name or area.name.strip() == "":
                errors.append(
                    ValidationError(
                        field=f"{area_prefix}.name",
                        code="EMPTY_AREA_NAME",
                        message=f"Branding area {idx + 1} has empty name",
                    )
                )

            # Rule 6: Price > 0
            if area.customization_price <= 0:
                errors.append(
                    ValidationError(
                        field=f"{area_prefix}.customization_price",
                        code="INVALID_PRICE",
                        message=f"Branding area '{area.name}' has invalid price {area.customization_price}, must be > 0",
                    )
                )

            # Rule 7: Valid coordinates (x, y >= 0)
            if area.x_coordinate < 0:
                errors.append(
                    ValidationError(
                        field=f"{area_prefix}.x_coordinate",
                        code="INVALID_COORDINATE",
                        message=f"Branding area '{area.name}' has negative x_coordinate: {area.x_coordinate}",
                    )
                )

            if area.y_coordinate < 0:
                errors.append(
                    ValidationError(
                        field=f"{area_prefix}.y_coordinate",
                        code="INVALID_COORDINATE",
                        message=f"Branding area '{area.name}' has negative y_coordinate: {area.y_coordinate}",
                    )
                )

            # Rule 8: Width and height > 0
            if area.width <= 0:
                errors.append(
                    ValidationError(
                        field=f"{area_prefix}.width",
                        code="INVALID_DIMENSION",
                        message=f"Branding area '{area.name}' has invalid width: {area.width}, must be > 0",
                    )
                )

            if area.height <= 0:
                errors.append(
                    ValidationError(
                        field=f"{area_prefix}.height",
                        code="INVALID_DIMENSION",
                        message=f"Branding area '{area.name}' has invalid height: {area.height}, must be > 0",
                    )
                )

            # Rule 9: Has reference_image_id
            if not area.reference_image_id:
                errors.append(
                    ValidationError(
                        field=f"{area_prefix}.reference_image_id",
                        code="MISSING_REFERENCE_IMAGE",
                        message=f"Branding area '{area.name}' is missing reference_image_id",
                    )
                )
                continue  # Cannot validate image without ID

            # Rule 10: Reference image exists
            stmt = select(ProductImage).where(
                ProductImage.id == area.reference_image_id
            )
            result = await self.db.execute(stmt)
            ref_image = result.scalar_one_or_none()

            if not ref_image:
                errors.append(
                    ValidationError(
                        field=f"{area_prefix}.reference_image_id",
                        code="REFERENCE_IMAGE_NOT_FOUND",
                        message=f"Branding area '{area.name}' references non-existent image ID {area.reference_image_id}",
                    )
                )
                continue

            # Rule 11: Reference image belongs to same product
            if ref_image.product_id != product_id:
                errors.append(
                    ValidationError(
                        field=f"{area_prefix}.reference_image_id",
                        code="IMAGE_PRODUCT_MISMATCH",
                        message=f"Branding area '{area.name}' references image from different product (image product_id={ref_image.product_id})",
                    )
                )

        return ValidationResult(is_valid=len(errors) == 0, errors=errors)

    async def delete_entire_customization(
        self, product_id: int, admin_id: int
    ) -> Dict[str, Any]:
        """
        Delete all customization settings for a product.

        Args:
            product_id: ID of product
            admin_id: ID of admin performing deletion (for audit)

        Returns:
            Dict with deletion summary

        Raises:
            HTTPException: If product not found or is published

        Business Rules:
        - Cannot delete customization from published products
        - Deletes all ProductBrandingArea records
        - Sets has_customization=False
        - Transaction safety (all-or-nothing)
        """
        # Fetch product
        stmt = select(Product).where(Product.id == product_id)
        result = await self.db.execute(stmt)
        product = result.scalar_one_or_none()

        if not product:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Product with ID {product_id} not found",
            )

        # Rule: Cannot modify published products
        if product.status == ProductStatus.PUBLISHED:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Cannot delete customization from published product. Unpublish first.",
            )

        # Count areas before deletion
        stmt = select(ProductBrandingArea).where(
            ProductBrandingArea.product_id == product_id
        )
        result = await self.db.execute(stmt)
        areas = result.scalars().all()
        areas_count = len(areas)

        # Delete all branding areas
        stmt = delete(ProductBrandingArea).where(
            ProductBrandingArea.product_id == product_id
        )
        await self.db.execute(stmt)

        # Disable is_customizable flag
        product.is_customizable = False
        self.db.add(product)

        # Commit transaction
        await self.db.commit()

        return {
            "success": True,
            "deleted_areas_count": areas_count,
            "product_id": product_id,
            "is_customizable": False,
            "message": f"Deleted {areas_count} branding area(s) and disabled customization",
        }

    async def delete_brand_area(
        self, product_id: int, area_id: int, admin_id: int
    ) -> Dict[str, Any]:
        """
        Delete a specific branding area.

        Args:
            product_id: ID of product
            area_id: ID of branding area to delete
            admin_id: ID of admin performing deletion

        Returns:
            Dict with deletion summary

        Raises:
            HTTPException: If product/area not found, published, or area doesn't belong to product

        Business Rules:
        - Cannot delete from published products
        - If last area is deleted, auto-disable has_customization
        - Validates area belongs to product (security check)
        - Transaction safety
        """
        # Fetch product
        stmt = select(Product).where(Product.id == product_id)
        result = await self.db.execute(stmt)
        product = result.scalar_one_or_none()

        if not product:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Product with ID {product_id} not found",
            )

        # Rule: Cannot modify published products
        if product.status == ProductStatus.PUBLISHED:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Cannot delete branding area from published product. Unpublish first.",
            )

        # Fetch branding area
        stmt = select(ProductBrandingArea).where(ProductBrandingArea.id == area_id)
        result = await self.db.execute(stmt)
        area = result.scalar_one_or_none()

        if not area:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Branding area with ID {area_id} not found",
            )

        # Security check: Area must belong to product
        if area.product_id != product_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Branding area {area_id} does not belong to product {product_id}",
            )

        # Count remaining areas
        stmt = select(ProductBrandingArea).where(
            ProductBrandingArea.product_id == product_id
        )
        result = await self.db.execute(stmt)
        all_areas = result.scalars().all()
        remaining_count = len(all_areas) - 1  # Subtract the one being deleted

        # Delete the branding area
        await self.db.delete(area)

        # Auto-disable if last area
        auto_disabled = False
        if remaining_count == 0:
            product.is_customizable = False
            self.db.add(product)
            auto_disabled = True

        # Commit transaction
        await self.db.commit()

        return {
            "success": True,
            "deleted_area_id": area_id,
            "deleted_area_name": area.name,
            "product_id": product_id,
            "remaining_areas_count": remaining_count,
            "auto_disabled_customization": auto_disabled,
            "message": f"Deleted branding area '{area.name}'. {remaining_count} area(s) remaining.",
        }

    async def can_publish_product(self, product_id: int) -> ValidationResult:
        """
        Check if product can be published (alias for validate_step4_customization).

        Acts as validation gate for publishing products with customization.
        If product has is_customizable=True, runs full validation.
        If is_customizable=False, returns valid immediately.

        Args:
            product_id: ID of product to check

        Returns:
            ValidationResult with is_valid flag
        """
        # Fetch product
        stmt = select(Product).where(Product.id == product_id)
        result = await self.db.execute(stmt)
        product = result.scalar_one_or_none()

        if not product:
            return ValidationResult(
                is_valid=False,
                errors=[
                    ValidationError(
                        field="product_id",
                        code="PRODUCT_NOT_FOUND",
                        message=f"Product with ID {product_id} does not exist",
                    )
                ],
            )

        # If no customization, no validation needed
        if not product.is_customizable:
            return ValidationResult(is_valid=True, errors=[])

        # Run full customization validation
        return await self.validate_step4_customization(product_id)
