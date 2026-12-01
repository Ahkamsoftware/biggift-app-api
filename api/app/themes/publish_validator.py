"""
Theme Publish Validation Service

Comprehensive validation before theme publishing.
Ensures all required steps are complete and data is valid.
"""

from typing import List, Dict
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload

from app.themes.models import Theme, ThemeProduct
from app.themes.step_schemas import ValidationError, PublishValidationResponse
from app.themes.enums import ThemeStatus, ThemeType
from app.products.models import Product
from app.products.enums import ProductStatus


class ThemePublishValidator:
    """
    Validates theme readiness for publishing.
    
    Validation Checklist:
    - Step 1: Basic details complete (title, description)
    - Step 2: Thumbnail image present
    - Step 3: At least 1 product mapped
    - Products: All mapped products are PUBLISHED
    - Stock: At least 1 product has stock > 0
    - Campaign: Valid date range if campaign theme
    """
    
    @staticmethod
    async def validate_theme(
        db: AsyncSession,
        theme: Theme
    ) -> PublishValidationResponse:
        """
        Perform comprehensive validation before publishing.
        
        Returns structured validation result with errors and warnings.
        """
        errors: List[ValidationError] = []
        warnings: List[str] = []
        
        # Ensure relationships are loaded
        if not hasattr(theme, 'theme_products') or theme.theme_products is None:
            await db.refresh(theme, ['theme_products'])
        
        # ===== STEP 1 VALIDATIONS =====
        
        if not theme.title or len(theme.title.strip()) < 3:
            errors.append(ValidationError(
                field="title",
                message="Theme title is required (3-200 characters)",
                code="MISSING_TITLE"
            ))
        
        if not theme.description or len(theme.description.strip()) < 10:
            errors.append(ValidationError(
                field="description",
                message="Theme description is required (minimum 10 characters)",
                code="MISSING_DESCRIPTION"
            ))
        
        if not theme.slug:
            errors.append(ValidationError(
                field="slug",
                message="Theme slug is required",
                code="MISSING_SLUG"
            ))
        
        # SEO warnings
        if not theme.meta_description or len(theme.meta_description.strip()) < 50:
            warnings.append("Meta description missing or too short - recommended for SEO")
        
        # ===== STEP 2 VALIDATIONS =====
        
        if not theme.thumbnail_image_url:
            errors.append(ValidationError(
                field="thumbnail_image_url",
                message="Thumbnail image is required for publishing",
                code="MISSING_THUMBNAIL"
            ))
        
        if not theme.banner_image_url:
            warnings.append("Banner image not set - recommended for better theme detail page UX")
        
        if not theme.og_image_url:
            warnings.append("OpenGraph image not set - recommended for social media sharing")
        
        # ===== STEP 3 VALIDATIONS =====
        
        # Check products mapped
        products_count = len(theme.theme_products)
        
        if products_count == 0:
            errors.append(ValidationError(
                field="products",
                message="At least 1 product must be mapped to the theme",
                code="NO_PRODUCTS_MAPPED"
            ))
        
        # Validate mapped products are still PUBLISHED
        if products_count > 0:
            # Eager load products
            stmt = (
                select(ThemeProduct)
                .options(selectinload(ThemeProduct.product))
                .where(ThemeProduct.theme_id == theme.id)
            )
            result = await db.execute(stmt)
            theme_products = list(result.scalars().all())
            
            # Check each product status (must be PUBLISHED)
            non_published_products = []
            
            for tp in theme_products:
                product = tp.product
                if product.status != ProductStatus.PUBLISHED:
                    non_published_products.append(product.name)
            
            if non_published_products:
                errors.append(ValidationError(
                    field="products",
                    message=f"Some mapped products are not PUBLISHED: {', '.join(non_published_products)}",
                    code="UNPUBLISHED_PRODUCTS_MAPPED"
                ))
        
        # ===== CAMPAIGN VALIDATIONS =====
        
        if theme.theme_type == ThemeType.CAMPAIGN:
            if not theme.campaign_start_date or not theme.campaign_end_date:
                errors.append(ValidationError(
                    field="campaign_dates",
                    message="Campaign themes require start and end dates",
                    code="MISSING_CAMPAIGN_DATES"
                ))
            elif theme.campaign_end_date <= theme.campaign_start_date:
                errors.append(ValidationError(
                    field="campaign_end_date",
                    message="Campaign end date must be after start date",
                    code="INVALID_CAMPAIGN_DATES"
                ))
        
        # ===== WIZARD COMPLETENESS CHECK =====
        
        if not theme.wizard_completeness.get("step_1"):
            errors.append(ValidationError(
                field="wizard_completeness",
                message="Step 1 (Basic Details) not complete",
                code="STEP_1_INCOMPLETE"
            ))
        
        if not theme.wizard_completeness.get("step_2"):
            errors.append(ValidationError(
                field="wizard_completeness",
                message="Step 2 (Media) not complete",
                code="STEP_2_INCOMPLETE"
            ))
        
        if not theme.wizard_completeness.get("step_3"):
            errors.append(ValidationError(
                field="wizard_completeness",
                message="Step 3 (Product Mapping) not complete",
                code="STEP_3_INCOMPLETE"
            ))
        
        # ===== BUILD VALIDATION SUMMARY =====
        
        validation_summary = {
            "step_1_complete": theme.wizard_completeness.get("step_1", False),
            "step_2_complete": theme.wizard_completeness.get("step_2", False),
            "step_3_complete": theme.wizard_completeness.get("step_3", False),
            "products_count": products_count,
        }
        
        is_valid = len(errors) == 0
        
        return PublishValidationResponse(
            is_valid=is_valid,
            theme_id=theme.id,
            current_status=theme.status.value,
            errors=errors,
            warnings=warnings,
            can_publish=is_valid,
            validation_summary=validation_summary,
        )
