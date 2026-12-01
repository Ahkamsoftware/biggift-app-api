"""
Product Image Upload Routes

Admin endpoints for managing product images with color variant support.
"""

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    status,
    Request,
    UploadFile,
    File,
    Form,
)
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from typing import List, Optional

from app.core.db import get_session
from app.auth.dependencies import get_current_active_user
from app.rbac.dependencies import require_permission
from app.users.models import User
from app.products.models import Product, ProductImage, ProductVariant
from app.core.permissions import PRODUCT_UPDATE
from app.core.media_service import MediaUploadService

router = APIRouter(prefix="/admin/products", tags=["Admin - Product Images"])


@router.post(
    "/{product_id}/images",
    status_code=status.HTTP_201_CREATED,
)
@require_permission(PRODUCT_UPDATE)
async def upload_product_image(
    product_id: int,
    file: UploadFile = File(...),
    color_variant_id: Optional[int] = Form(None),
    is_primary: bool = Form(False),
    alt_text: Optional[str] = Form(None),
    display_order: int = Form(0),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Upload a product image with optional color variant association.

    Features:
    - Associate image with specific color variant
    - Mark as primary image for variant
    - Set display order
    - Add alt text for SEO

    Requires: PRODUCT_UPDATE permission
    """
    # Verify product exists
    result = await db.execute(select(Product).where(Product.id == product_id))
    product = result.scalar_one_or_none()

    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Product with id {product_id} not found",
        )

    # Verify color variant exists if provided
    if color_variant_id:
        result = await db.execute(
            select(ProductVariant).where(
                and_(
                    ProductVariant.id == color_variant_id,
                    ProductVariant.product_id == product_id,
                )
            )
        )
        variant = result.scalar_one_or_none()

        if not variant:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Color variant with id {color_variant_id} not found for this product",
            )

        # If marking as primary, unmark other primary images for this variant
        if is_primary:
            result = await db.execute(
                select(ProductImage).where(
                    and_(
                        ProductImage.product_id == product_id,
                        ProductImage.color_variant_id == color_variant_id,
                        ProductImage.is_primary_for_variant == True,
                    )
                )
            )
            existing_primary = result.scalars().all()
            for img in existing_primary:
                img.is_primary_for_variant = False

    # Upload image to Cloudinary
    cloudinary_service = MediaUploadService()
    upload_result = await cloudinary_service.upload_product_image(
        file,
        product_id,
        folder="products",
    )

    # Create product image record
    product_image = ProductImage(
        product_id=product_id,
        image_url=upload_result["url"],
        alt_text=alt_text or f"{product.name} image",
        display_order=display_order,
        color_variant_id=color_variant_id,
        is_primary_for_variant=is_primary,
    )

    db.add(product_image)
    await db.commit()
    await db.refresh(product_image)

    return {
        "id": product_image.id,
        "product_id": product_image.product_id,
        "image_url": product_image.image_url,
        "color_variant_id": product_image.color_variant_id,
        "is_primary_for_variant": product_image.is_primary_for_variant,
        "display_order": product_image.display_order,
        "alt_text": product_image.alt_text,
    }


@router.get(
    "/{product_id}/images",
)
async def list_product_images(
    product_id: int,
    color_variant_id: Optional[int] = None,
    db: AsyncSession = Depends(get_session),
):
    """
    List all images for a product, optionally filtered by color variant.
    """
    query = select(ProductImage).where(ProductImage.product_id == product_id)

    if color_variant_id:
        query = query.where(ProductImage.color_variant_id == color_variant_id)

    query = query.order_by(ProductImage.display_order, ProductImage.id)

    result = await db.execute(query)
    images = result.scalars().all()

    return [
        {
            "id": img.id,
            "product_id": img.product_id,
            "image_url": img.image_url,
            "color_variant_id": img.color_variant_id,
            "is_primary_for_variant": img.is_primary_for_variant,
            "display_order": img.display_order,
            "alt_text": img.alt_text,
        }
        for img in images
    ]


@router.delete(
    "/images/{image_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
@require_permission(PRODUCT_UPDATE)
async def delete_product_image(
    image_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Delete a product image.

    Requires: PRODUCT_UPDATE permission
    """
    result = await db.execute(select(ProductImage).where(ProductImage.id == image_id))
    image = result.scalar_one_or_none()

    if not image:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Product image with id {image_id} not found",
        )

    await db.delete(image)
    await db.commit()

    return None
