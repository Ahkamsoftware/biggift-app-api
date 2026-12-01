"""
Product Preview Rendering Service

Service for generating product preview images with customization overlays.
Uses PIL/Pillow for image manipulation and Cloudinary for storage.
"""

from PIL import Image, ImageDraw, ImageFont
from io import BytesIO
import requests
from typing import Optional, Dict
import cloudinary
import cloudinary.uploader
from fastapi import HTTPException, status

from app.core.config import settings


class PreviewService:
    """Service for generating product preview images with customization overlays."""

    @staticmethod
    def download_image(url: str) -> Image.Image:
        """
        Download an image from URL and return PIL Image object.

        Args:
            url: Image URL

        Returns:
            PIL Image object
        """
        try:
            response = requests.get(url, timeout=10)
            response.raise_for_status()
            return Image.open(BytesIO(response.content)).convert("RGBA")
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Failed to download image: {str(e)}",
            )

    @staticmethod
    def resize_image_to_fit(
        image: Image.Image,
        max_width: int,
        max_height: int,
    ) -> Image.Image:
        """
        Resize image to fit within max dimensions while maintaining aspect ratio.

        Args:
            image: PIL Image
            max_width: Maximum width
            max_height: Maximum height

        Returns:
            Resized PIL Image
        """
        image.thumbnail((max_width, max_height), Image.Resampling.LANCZOS)
        return image

    @staticmethod
    def overlay_logo(
        base_image: Image.Image,
        logo_image: Image.Image,
        position: Dict[str, float],
        max_logo_width: Optional[int] = None,
        max_logo_height: Optional[int] = None,
    ) -> Image.Image:
        """
        Overlay a logo on the base product image.

        Args:
            base_image: Base product image
            logo_image: Logo to overlay
            position: Position dict with x, y, scale, rotation
            max_logo_width: Maximum logo width in pixels
            max_logo_height: Maximum logo height in pixels

        Returns:
            Combined image
        """
        # Create a copy to avoid modifying original
        result = base_image.copy()

        # Resize logo if needed
        if max_logo_width and max_logo_height:
            logo_image = PreviewService.resize_image_to_fit(
                logo_image, max_logo_width, max_logo_height
            )

        # Apply scale if specified
        scale = position.get("scale", 1.0)
        if scale != 1.0:
            new_width = int(logo_image.width * scale)
            new_height = int(logo_image.height * scale)
            logo_image = logo_image.resize(
                (new_width, new_height), Image.Resampling.LANCZOS
            )

        # Apply rotation if specified
        rotation = position.get("rotation", 0)
        if rotation != 0:
            logo_image = logo_image.rotate(rotation, expand=True)

        # Calculate position (x, y are percentages of base image size)
        x_percent = position.get("x", 0.5)
        y_percent = position.get("y", 0.5)

        x = int(base_image.width * x_percent) - (logo_image.width // 2)
        y = int(base_image.height * y_percent) - (logo_image.height // 2)

        # Paste logo with alpha channel
        result.paste(logo_image, (x, y), logo_image)

        return result

    @staticmethod
    def add_text_overlay(
        base_image: Image.Image,
        text: str,
        position: Dict[str, float],
        font_size: int = 40,
        color: str = "#000000",
        font_name: Optional[str] = None,
    ) -> Image.Image:
        """
        Add text overlay to the base image.

        Args:
            base_image: Base product image
            text: Text to overlay
            position: Position dict with x, y, rotation
            font_size: Font size in pixels
            color: Text color in hex format
            font_name: Font name (defaults to system default)

        Returns:
            Image with text overlay
        """
        result = base_image.copy()
        draw = ImageDraw.Draw(result)

        # Try to load font, fall back to default if not available
        try:
            if font_name:
                font = ImageFont.truetype(font_name, font_size)
            else:
                # Try to use a common system font
                font = ImageFont.truetype("arial.ttf", font_size)
        except:
            # Fall back to default font
            font = ImageFont.load_default()

        # Calculate position
        x_percent = position.get("x", 0.5)
        y_percent = position.get("y", 0.5)

        # Get text bounding box
        bbox = draw.textbbox((0, 0), text, font=font)
        text_width = bbox[2] - bbox[0]
        text_height = bbox[3] - bbox[1]

        x = int(base_image.width * x_percent) - (text_width // 2)
        y = int(base_image.height * y_percent) - (text_height // 2)

        # Convert hex color to RGB
        color_rgb = tuple(int(color.lstrip("#")[i : i + 2], 16) for i in (0, 2, 4))

        # Draw text
        draw.text((x, y), text, fill=color_rgb, font=font)

        return result

    @staticmethod
    async def generate_preview(
        product_image_url: str,
        logo_url: Optional[str] = None,
        text: Optional[str] = None,
        logo_position: Optional[Dict[str, float]] = None,
        text_position: Optional[Dict[str, float]] = None,
        text_color: str = "#000000",
        text_font_size: int = 40,
        max_logo_width: Optional[int] = None,
        max_logo_height: Optional[int] = None,
    ) -> Dict[str, str]:
        """
        Generate a preview image with logo and/or text overlay.

        Args:
            product_image_url: Base product image URL
            logo_url: Logo image URL (optional)
            text: Text to overlay (optional)
            logo_position: Logo position dict
            text_position: Text position dict
            text_color: Text color in hex
            text_font_size: Text font size
            max_logo_width: Maximum logo width
            max_logo_height: Maximum logo height

        Returns:
            Dict with preview image URL and metadata
        """
        try:
            # Download base product image
            base_image = PreviewService.download_image(product_image_url)

            # Apply logo overlay if provided
            if logo_url and logo_position:
                logo_image = PreviewService.download_image(logo_url)
                base_image = PreviewService.overlay_logo(
                    base_image,
                    logo_image,
                    logo_position,
                    max_logo_width,
                    max_logo_height,
                )

            # Apply text overlay if provided
            if text and text_position:
                base_image = PreviewService.add_text_overlay(
                    base_image,
                    text,
                    text_position,
                    font_size=text_font_size,
                    color=text_color,
                )

            # Convert to RGB for JPEG (remove alpha channel)
            if base_image.mode == "RGBA":
                rgb_image = Image.new("RGB", base_image.size, (255, 255, 255))
                rgb_image.paste(base_image, mask=base_image.split()[3])
                base_image = rgb_image

            # Save to BytesIO
            output = BytesIO()
            base_image.save(output, format="JPEG", quality=90)
            output.seek(0)

            # Upload to Cloudinary
            result = cloudinary.uploader.upload(
                output,
                folder="biggift/previews",
                resource_type="image",
                transformation=[
                    {"quality": "auto"},
                    {"fetch_format": "auto"},
                ],
            )

            return {
                "preview_url": result["secure_url"],
                "public_id": result["public_id"],
                "width": result.get("width"),
                "height": result.get("height"),
            }

        except HTTPException:
            raise
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Failed to generate preview: {str(e)}",
            )
