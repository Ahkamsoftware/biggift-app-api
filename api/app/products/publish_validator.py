"""
Product Publish Validation Service

Comprehensive validation service for product publishing workflow.
Ensures all required steps are completed before status change to ACTIVE.
"""

from app.products.step_schemas import PublishValidationResponse
from typing import List, Dict, Optional, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload

from app.products.models import (
    Product,
    ProductVariant,
    ProductImage,
    ProductBrandingArea,
)
from app.products.step_schemas import ValidationError
from app.customizations.models import BrandingArea
from app.products.customization_service import CustomizationService
from app.products.customization_validator_service import CustomizationValidatorService


class PublishValidator:
    """
    Validates product readiness for publishing.

    Checks:
    - Step 1: Basic details complete
    - Step 2: Description exists
    - Step 3: At least one image
    - Step 4: Branding areas (optional but recommended)
    - Variants: At least one variant exists
    - Pricing: Valid pricing structure
    - Stock: Non-negative stock
    """

    @staticmethod
    async def validate_product(
        db: AsyncSession, product: Product
    ) -> PublishValidationResponse:
        """
        Perform comprehensive validation before publishing.

        Returns:
            PublishValidationResponse with validation results
        """
        from app.products.step_schemas import PublishValidationResponse, ValidationError

        errors: List[ValidationError] = []
        warnings: List[str] = []

        # Load relationships if not loaded
        from sqlalchemy import inspect
        inspector = inspect(product)
        unloaded = inspector.unloaded
        to_refresh = []
        for rel in ["variants", "images", "product_branding_areas", "subcategory", "branding_areas"]:
            if rel in unloaded:
                to_refresh.append(rel)
        if to_refresh:
            await db.refresh(product, to_refresh)

        # ===== STEP 1 VALIDATIONS =====

        if not product.name or len(product.name.strip()) < 3:
            errors.append(
                ValidationError(
                    field="name",
                    message="Product name must be at least 3 characters",
                    code="INVALID_PRODUCT_NAME",
                )
            )

        if not product.subcategory_id:
            errors.append(
                ValidationError(
                    field="subcategory_id",
                    message="Subcategory is required",
                    code="MISSING_SUBCATEGORY",
                )
            )

        if not product.base_price or product.base_price <= 0:
            errors.append(
                ValidationError(
                    field="base_price",
                    message="Base price must be greater than 0",
                    code="INVALID_BASE_PRICE",
                )
            )

        if product.tax_rate < 0 or product.tax_rate > 100:
            errors.append(
                ValidationError(
                    field="tax_rate",
                    message="Tax rate must be between 0 and 100",
                    code="INVALID_TAX_RATE",
                )
            )

        # ===== VARIANTS VALIDATION =====

        if not product.variants or len(product.variants) == 0:
            errors.append(
                ValidationError(
                    field="variants",
                    message="At least one product variant is required",
                    code="MISSING_VARIANTS",
                )
            )
        else:
            # Validate each variant has stock
            for variant in product.variants:
                # Use variant.stock directly instead of stock_record to avoid lazy loading
                if variant.stock < 0:
                    errors.append(
                        ValidationError(
                            field=f"variant.{variant.id}.stock",
                            message=f"Variant '{variant.name}' has negative stock",
                            code="INVALID_VARIANT_STOCK",
                        )
                    )

                if variant.stock == 0:
                    warnings.append(
                        f"Variant '{variant.name}' has zero stock - will be unavailable"
                    )

        # ===== STEP 2 VALIDATIONS =====

        if not product.description or len(product.description.strip()) < 50:
            errors.append(
                ValidationError(
                    field="description",
                    message="Description must be at least 50 characters",
                    code="MISSING_DESCRIPTION",
                )
            )

        if not product.meta_title or len(product.meta_title.strip()) < 10:
            warnings.append("Meta title is missing or too short - important for SEO")

        if not product.meta_description or len(product.meta_description.strip()) < 50:
            warnings.append(
                "Meta description is missing or too short - important for SEO"
            )

        # ===== STEP 3 VALIDATIONS =====

        if not product.images or len(product.images) == 0:
            errors.append(
                ValidationError(
                    field="images",
                    message="At least one product image is required",
                    code="MISSING_IMAGES",
                )
            )
        else:
            # Check if primary image is set
            primary_images = [
                img for img in product.images if img.is_primary_for_variant
            ]
            if not primary_images:
                warnings.append(
                    "No primary image set - first image will be used as primary"
                )

        # ===== STEP 4 VALIDATIONS (CUSTOMIZATION) =====

        # If product has customization enabled, validate using new validator service
        if product.is_customizable:
            validator = CustomizationValidatorService(db)
            validation_result = await validator.validate_step4_customization(product.id)

            if not validation_result.is_valid:
                for error in validation_result.errors:
                    errors.append(
                        ValidationError(
                            field=error.field, message=error.message, code=error.code
                        )
                    )

        # Additional customization warnings
        if product.is_customizable:
            branding_areas = (
                product.product_branding_areas
                if hasattr(product, "product_branding_areas")
                else []
            )
            if branding_areas:
                # Check if prices are set
                zero_price_areas = [
                    area.name
                    for area in branding_areas
                    if area.customization_price == 0
                ]
                if zero_price_areas:
                    warnings.append(
                        f"Branding areas with zero price: {', '.join(zero_price_areas)}"
                    )

        return PublishValidationResponse(
            is_valid=len(errors) == 0, errors=errors, warnings=warnings
        )

    @staticmethod
    def _calculate_current_step(product: Product) -> int:
        """
        Calculate the current step based on completed data.

        Returns:
            1, 2, 3, or 4 based on what's completed
        """
        step = 1

        # Step 1 complete?
        if (
            product.product_name
            and product.category_id
            and product.subcategory_id
            and product.base_price
            and product.base_price > 0
        ):
            step = 2
        else:
            return 1

        # Step 2 complete?
        if product.full_description and len(product.full_description.strip()) >= 50:
            step = 3
        else:
            return 2

        # Step 3 complete?
        if product.images and len(product.images) > 0:
            step = 4
        else:
            return 3

        # Step 4 complete?
        if product.is_customizable:
            if product.branding_areas and len(product.branding_areas) > 0:
                step = 4
            else:
                return 3  # Need to complete branding areas
        else:
            step = 4  # Not customizable, so step 4 is optional

        return step

    @staticmethod
    async def validate_step1_completion(
        db: AsyncSession, product: Product
    ) -> Dict[str, Any]:
        """Validate Step 1 specific requirements"""
        errors = []

        if not product.product_name or len(product.product_name.strip()) < 3:
            errors.append(
                ValidationError(
                    field="product_name",
                    message="Product name is required (min 3 characters)",
                    code="INVALID_PRODUCT_NAME",
                )
            )

        if not product.category_id:
            errors.append(
                ValidationError(
                    field="category_id",
                    message="Category is required",
                    code="MISSING_CATEGORY",
                )
            )

        if not product.subcategory_id:
            errors.append(
                ValidationError(
                    field="subcategory_id",
                    message="Subcategory is required",
                    code="MISSING_SUBCATEGORY",
                )
            )

        if not product.base_price or product.base_price <= 0:
            errors.append(
                ValidationError(
                    field="base_price",
                    message="Base price must be greater than 0",
                    code="INVALID_BASE_PRICE",
                )
            )

        # Check variants exist
        await db.refresh(product, ["variants"])
        if not product.variants or len(product.variants) == 0:
            errors.append(
                ValidationError(
                    field="variants",
                    message="At least one variant is required",
                    code="MISSING_VARIANTS",
                )
            )

        return {"valid": len(errors) == 0, "errors": errors}

    @staticmethod
    async def validate_step2_completion(
        db: AsyncSession, product: Product
    ) -> Dict[str, Any]:
        """Validate Step 2 specific requirements"""
        errors = []
        warnings = []

        if not product.full_description or len(product.full_description.strip()) < 50:
            errors.append(
                ValidationError(
                    field="full_description",
                    message="Full description is required (min 50 characters)",
                    code="MISSING_DESCRIPTION",
                )
            )

        if not product.short_description:
            warnings.append(
                "Short description is recommended for better product listings"
            )

        if not product.meta_title:
            warnings.append("Meta title is recommended for SEO")

        if not product.meta_description:
            warnings.append("Meta description is recommended for SEO")

        return {"valid": len(errors) == 0, "errors": errors, "warnings": warnings}

    @staticmethod
    async def validate_step3_completion(
        db: AsyncSession, product: Product
    ) -> Dict[str, Any]:
        """Validate Step 3 specific requirements"""
        errors = []
        warnings = []

        await db.refresh(product, ["images"])

        if not product.images or len(product.images) == 0:
            errors.append(
                ValidationError(
                    field="images",
                    message="At least one product image is required",
                    code="MISSING_IMAGES",
                )
            )
        else:
            # Check primary image
            primary_images = [img for img in product.images if img.is_primary_for_variant]
            if not primary_images:
                warnings.append("No primary image set - first image will be used")

        return {"valid": len(errors) == 0, "errors": errors, "warnings": warnings}

    @staticmethod
    async def validate_step4_completion(
        db: AsyncSession, product: Product
    ) -> Dict[str, Any]:
        """Validate Step 4 specific requirements"""
        warnings = []

        await db.refresh(product, ["branding_areas"])

        if product.is_customizable and (
            not product.branding_areas or len(product.branding_areas) == 0
        ):
            warnings.append("Product is customizable but no branding areas defined")

        return {
            "valid": True,  # Step 4 is always valid (branding is optional)
            "errors": [],
            "warnings": warnings,
        }

    @staticmethod
    async def can_proceed_to_step(
        db: AsyncSession, product: Product, target_step: int
    ) -> Dict[str, Any]:
        """
        Check if product can proceed to a specific step.

        Args:
            db: Database session
            product: Product instance
            target_step: Step number (2, 3, or 4)

        Returns:
            Dict with valid status and errors
        """
        if target_step == 1:
            # Can always access step 1
            return {"valid": True, "errors": []}

        if target_step == 2:
            # Must complete step 1 first
            return await PublishValidator.validate_step1_completion(db, product)

        if target_step == 3:
            # Must complete step 1 and 2
            step1_result = await PublishValidator.validate_step1_completion(db, product)
            if not step1_result["valid"]:
                return step1_result

            return await PublishValidator.validate_step2_completion(db, product)

        if target_step == 4:
            # Must complete step 1, 2, and 3
            step1_result = await PublishValidator.validate_step1_completion(db, product)
            if not step1_result["valid"]:
                return step1_result

            step2_result = await PublishValidator.validate_step2_completion(db, product)
            if not step2_result["valid"]:
                return step2_result

            return await PublishValidator.validate_step3_completion(db, product)

        return {
            "valid": False,
            "errors": [
                ValidationError(
                    field="step", message="Invalid step number", code="INVALID_STEP"
                )
            ],
        }
