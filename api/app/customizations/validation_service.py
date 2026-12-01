"""
Customization Validation Service

Handles all validation logic for customization submissions.
Enforces branding area rules, file requirements, and business constraints.

CRITICAL: All validation happens SERVER-SIDE.
Frontend validation is for UX only, not security.

ASYNC Implementation.
"""

from decimal import Decimal
from typing import Optional, Tuple, Dict
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.customizations.models import BrandingArea
from app.customizations.enums import ContentType, FileFormat
import re
import logging

logger = logging.getLogger(__name__)


class ValidationError(Exception):
    """Raised when validation fails."""

    def __init__(self, message: str, field: Optional[str] = None):
        self.message = message
        self.field = field
        super().__init__(self.message)


class CustomizationValidator:
    """
    Server-side validation for customization submissions.

    SECURITY: Never trust frontend validation.
    """

    # Profanity filter (basic implementation - expand as needed)
    PROFANITY_WORDS = {
        "badword1",
        "badword2",
        # Add actual profanity words
    }

    @staticmethod
    async def validate_branding_area(
        db: AsyncSession, branding_area_id: int, product_id: int
    ) -> BrandingArea:
        """
        Validate that branding area exists and is active.

        ASYNC version.
        """
        result = await db.execute(
            select(BrandingArea).where(
                BrandingArea.id == branding_area_id,
                BrandingArea.product_id == product_id,
                BrandingArea.is_active == True,
            )
        )
        branding_area = result.scalar_one_or_none()

        if not branding_area:
            raise ValidationError(
                f"Branding area {branding_area_id} not found or inactive for product {product_id}",
                field="branding_area_id",
            )

        return branding_area

    @staticmethod
    def validate_content_type(
        branding_area: BrandingArea, content_type: ContentType
    ) -> None:
        """
        Validate that content type is allowed in branding area.
        """
        allowed = branding_area.allowed_content_type

        # Check if content type is allowed
        if allowed == ContentType.NONE:
            raise ValidationError(
                f"Customization not allowed in area '{branding_area.area_display_name}'",
                field="content_type",
            )

        if allowed == ContentType.LOGO and content_type != ContentType.LOGO:
            raise ValidationError(
                f"Only logo allowed in area '{branding_area.area_display_name}'",
                field="content_type",
            )

        if allowed == ContentType.TEXT and content_type != ContentType.TEXT:
            raise ValidationError(
                f"Only text allowed in area '{branding_area.area_display_name}'",
                field="content_type",
            )

        # BOTH allows both LOGO and TEXT
        if allowed == ContentType.BOTH and content_type not in [
            ContentType.LOGO,
            ContentType.TEXT,
            ContentType.BOTH,
        ]:
            raise ValidationError(
                f"Invalid content type for area '{branding_area.area_display_name}'",
                field="content_type",
            )

    @staticmethod
    def validate_file_format(
        branding_area: BrandingArea, file_format: str
    ) -> FileFormat:
        """
        Validate file format is allowed.
        """
        file_format_upper = file_format.upper()

        # Check if format is valid enum
        try:
            format_enum = FileFormat[file_format_upper]
        except KeyError:
            raise ValidationError(
                f"Invalid file format: {file_format}. Allowed: PNG, JPG, JPEG, SVG, PDF",
                field="file_format",
            )

        # Check if format is allowed in branding area
        allowed_formats = branding_area.allowed_file_formats or []
        if file_format_upper not in allowed_formats:
            raise ValidationError(
                f"File format {file_format} not allowed. Allowed: {', '.join(allowed_formats)}",
                field="file_format",
            )

        return format_enum

    @staticmethod
    def validate_file_size(branding_area: BrandingArea, file_size_bytes: int) -> None:
        """
        Validate file size is within limits.
        """
        max_size_bytes = branding_area.max_file_size_mb * 1024 * 1024

        if file_size_bytes > max_size_bytes:
            raise ValidationError(
                f"File size {file_size_bytes / 1024 / 1024:.2f}MB exceeds maximum {branding_area.max_file_size_mb}MB",
                field="file_size",
            )

        if file_size_bytes <= 0:
            raise ValidationError("File is empty", field="file_size")

    @staticmethod
    def validate_image_resolution(
        branding_area: BrandingArea,
        width_px: int,
        height_px: int,
        dpi: Optional[int] = None,
    ) -> None:
        """
        Validate image resolution meets minimum requirements.
        """
        if dpi and dpi < branding_area.min_resolution_dpi:
            raise ValidationError(
                f"Image resolution {dpi}dpi is below minimum {branding_area.min_resolution_dpi}dpi",
                field="resolution",
            )

        # Calculate minimum pixels based on physical size and DPI
        if branding_area.max_width_cm and branding_area.max_height_cm:
            # Convert cm to inches, then to pixels
            min_width_px = int(
                (float(branding_area.max_width_cm) / 2.54)
                * branding_area.min_resolution_dpi
            )
            min_height_px = int(
                (float(branding_area.max_height_cm) / 2.54)
                * branding_area.min_resolution_dpi
            )

            if width_px < min_width_px or height_px < min_height_px:
                raise ValidationError(
                    f"Image dimensions {width_px}x{height_px}px too small. Minimum: {min_width_px}x{min_height_px}px",
                    field="resolution",
                )

    @staticmethod
    def validate_aspect_ratio(
        branding_area: BrandingArea, 
        width_px: int, 
        height_px: int,
        tolerance: float = 0.2
    ) -> None:
        """
        Validate that the image aspect ratio is suitable for the branding area.
        Prevents EXTREME stretching or squashing.
        """
        if not branding_area.max_width_cm or not branding_area.max_height_cm:
            return

        target_ratio = float(branding_area.max_width_cm) / float(branding_area.max_height_cm)
        actual_ratio = float(width_px) / float(height_px)

        # Allow some flexibility (tolerance)
        if abs(actual_ratio - target_ratio) / target_ratio > tolerance:
            logger.warning(f"Aspect ratio warning: Target {target_ratio:.2f}, Actual {actual_ratio:.2f}")
            # We might not raise an exception, but store a warning or flag it for human review
            # For "Advanced Logic", let's raise if it's way off (e.g., > 50% off)
            if abs(actual_ratio - target_ratio) / target_ratio > 0.5:
                 raise ValidationError(
                    f"Logo aspect ratio ({actual_ratio:.2f}) is significantly different from branding area ({target_ratio:.2f}). "
                    "This may result in poor print quality or extreme stretching.",
                    field="aspect_ratio"
                )

    @staticmethod
    def calculate_mockup_placement(
        branding_area: BrandingArea,
        width_px: int,
        height_px: int,
        canvas_size: Tuple[int, int] = (800, 800)
    ) -> Dict:
        """
        Calculates optimal placement coordinates and scale for a proof mockup.
        
        Returns: {"x": int, "y": int, "scale": float, "is_auto_placed": bool}
        """
        canvas_w, canvas_h = canvas_size
        
        # Default placement rules from area
        rules = branding_area.placement_rules or {}
        alignment = rules.get("alignment", "center")
        
        # Target box in canvas (centered for now)
        # In a real system, BrandingArea might have canvas_coords
        target_box_w = canvas_w * 0.5
        target_box_h = canvas_h * 0.5
        
        # Calculate scale to fit
        scale_w = target_box_w / width_px
        scale_h = target_box_h / height_px
        scale = min(scale_w, scale_h, 1.0) # Don't upscale
        
        final_w = width_px * scale
        final_h = height_px * scale
        
        if alignment == "center":
            x = (canvas_w - final_w) / 2
            y = (canvas_h - final_h) / 2
        elif alignment == "top-left":
            x = canvas_w * 0.1
            y = canvas_h * 0.1
        else:
            x = (canvas_w - final_w) / 2
            y = (canvas_h - final_h) / 2

        return {
            "x": int(x),
            "y": int(y),
            "scale": float(scale),
            "is_auto_placed": True,
            "canvas_size": canvas_size
        }

    @staticmethod
    def validate_text_content(branding_area: BrandingArea, text: str) -> None:
        """
        Validate text content.
        """
        if not text or not text.strip():
            raise ValidationError("Text content cannot be empty", field="text_content")

        # Check length
        if branding_area.max_text_length:
            if len(text) > branding_area.max_text_length:
                raise ValidationError(
                    f"Text length {len(text)} exceeds maximum {branding_area.max_text_length}",
                    field="text_content",
                )

        # Profanity filter
        text_lower = text.lower()
        for word in CustomizationValidator.PROFANITY_WORDS:
            if word in text_lower:
                raise ValidationError(
                    "Text contains inappropriate content", field="text_content"
                )

    @staticmethod
    def validate_text_font(branding_area: BrandingArea, font: str) -> None:
        """
        Validate font is allowed.
        """
        allowed_fonts = branding_area.allowed_fonts
        if allowed_fonts and font not in allowed_fonts:
            raise ValidationError(
                f"Font '{font}' not allowed. Allowed: {', '.join(allowed_fonts)}",
                field="text_font",
            )

    @staticmethod
    def validate_color(color: str) -> None:
        """
        Validate color format.
        """
        # Hex color pattern
        hex_pattern = r"^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$"
        if not re.match(hex_pattern, color):
            # Could also validate color names, but hex is safer
            raise ValidationError(
                f"Invalid color format: {color}. Use hex format (e.g., #FF0000)",
                field="text_color",
            )

    @staticmethod
    def calculate_price(
        branding_area: BrandingArea,
        base_product_price: Decimal,
        content_type: ContentType,
    ) -> Tuple[Decimal, dict]:
        """
        Calculate customization price SERVER-SIDE.

        CRITICAL: Never trust frontend-calculated prices.
        """
        from app.customizations.enums import PriceImpactType

        impact_type = branding_area.price_impact_type
        impact_value = branding_area.price_impact_value

        if impact_type == PriceImpactType.FREE:
            calculated_price = Decimal("0.00")
        elif impact_type == PriceImpactType.FIXED:
            calculated_price = impact_value
        elif impact_type == PriceImpactType.PERCENTAGE:
            calculated_price = (base_product_price * impact_value) / Decimal("100")
        elif impact_type == PriceImpactType.TIERED:
            # Tiered pricing based on content type from area rules or defaults
            pricing_tiers = (
                branding_area.extra_data.get("pricing_tiers", {})
                if branding_area.extra_data
                else {}
            )

            # Fallback to hardcoded tiers if not defined in area
            if content_type.value in pricing_tiers:
                calculated_price = Decimal(str(pricing_tiers[content_type.value]))
            else:
                if content_type == ContentType.LOGO:
                    calculated_price = impact_value * Decimal("1.5")
                elif content_type == ContentType.BOTH:
                    calculated_price = impact_value * Decimal("2.0")
                else:
                    calculated_price = impact_value
        else:
            calculated_price = Decimal("0.00")

        # Round to 2 decimal places
        calculated_price = calculated_price.quantize(Decimal("0.01"))

        # Calculation metadata for audit trail
        metadata = {
            "branding_area_id": branding_area.id,
            "branding_area_version": branding_area.version,
            "price_impact_type": impact_type.value,
            "price_impact_value": float(impact_value),
            "base_product_price": float(base_product_price),
            "calculated_price": float(calculated_price),
            "content_type": content_type.value,
        }

        return calculated_price, metadata
