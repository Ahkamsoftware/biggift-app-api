"""
Product Preview Routes

Admin endpoints for generating product customization previews.
"""

from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional, Dict
from pydantic import BaseModel, Field

from app.core.db import get_session
from app.auth.dependencies import get_current_active_user
from app.users.models import User
from app.products.preview_service import PreviewService

router = APIRouter(prefix="/admin/products", tags=["Admin - Product Previews"])


class PreviewGenerationRequest(BaseModel):
    """Request to generate a product preview."""

    product_image_url: str = Field(..., description="Base product image URL")
    logo_url: Optional[str] = Field(None, description="Logo image URL")
    text: Optional[str] = Field(None, description="Text to overlay")
    logo_position: Optional[Dict[str, float]] = Field(
        None,
        description="Logo position {x: 0.5, y: 0.5, scale: 1.0, rotation: 0}",
    )
    text_position: Optional[Dict[str, float]] = Field(
        None,
        description="Text position {x: 0.5, y: 0.5}",
    )
    text_color: str = Field("#000000", description="Text color in hex format")
    text_font_size: int = Field(40, ge=10, le=200, description="Text font size")
    max_logo_width: Optional[int] = Field(
        None, description="Maximum logo width in pixels"
    )
    max_logo_height: Optional[int] = Field(
        None, description="Maximum logo height in pixels"
    )


class PreviewResponse(BaseModel):
    """Preview generation response."""

    preview_url: str
    public_id: str
    width: Optional[int]
    height: Optional[int]


@router.post(
    "/preview",
    response_model=PreviewResponse,
    status_code=status.HTTP_201_CREATED,
)
async def generate_product_preview(
    preview_data: PreviewGenerationRequest,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Generate a product customization preview.

    Creates a preview image showing how the product will look with:
    - Logo overlay (with positioning, scaling, rotation)
    - Text overlay (with custom font, color, positioning)

    The preview is uploaded to Cloudinary and a URL is returned.

    **Example Usage**:
    ```json
    {
      "product_image_url": "https://res.cloudinary.com/.../product.jpg",
      "logo_url": "https://res.cloudinary.com/.../logo.png",
      "logo_position": {
        "x": 0.5,
        "y": 0.3,
        "scale": 0.8,
        "rotation": 0
      },
      "text": "Company Name",
      "text_position": {
        "x": 0.5,
        "y": 0.7
      },
      "text_color": "#FFFFFF",
      "text_font_size": 48
    }
    ```
    """
    result = await PreviewService.generate_preview(
        product_image_url=preview_data.product_image_url,
        logo_url=preview_data.logo_url,
        text=preview_data.text,
        logo_position=preview_data.logo_position,
        text_position=preview_data.text_position,
        text_color=preview_data.text_color,
        text_font_size=preview_data.text_font_size,
        max_logo_width=preview_data.max_logo_width,
        max_logo_height=preview_data.max_logo_height,
    )

    return PreviewResponse(
        preview_url=result["preview_url"],
        public_id=result["public_id"],
        width=int(result["width"]) if result.get("width") else None,
        height=int(result["height"]) if result.get("height") else None,
    )


@router.post(
    "/preview/quick",
    response_model=PreviewResponse,
)
async def generate_quick_preview(
    product_image_url: str,
    logo_url: Optional[str] = None,
    text: Optional[str] = None,
    current_user: User = Depends(get_current_active_user),
):
    """
    Generate a quick preview with default positioning.

    Simplified endpoint for quick previews with centered positioning.
    """
    # Default centered positions
    logo_position = (
        {"x": 0.5, "y": 0.5, "scale": 0.6, "rotation": 0} if logo_url else None
    )
    text_position = {"x": 0.5, "y": 0.8} if text else None

    result = await PreviewService.generate_preview(
        product_image_url=product_image_url,
        logo_url=logo_url,
        text=text,
        logo_position=logo_position,
        text_position=text_position,
    )

    return PreviewResponse(
        preview_url=result["preview_url"],
        public_id=result["public_id"],
        width=int(result["width"]) if result.get("width") else None,
        height=int(result["height"]) if result.get("height") else None,
    )
