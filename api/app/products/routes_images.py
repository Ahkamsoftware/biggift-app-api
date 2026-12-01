"""
Product Image Management Routes
================================

Admin endpoints for uploading and managing product images.
Integrates with Cloudinary for image storage and transformation.
"""

from fastapi import APIRouter, Depends, HTTPException, Request, status, File, UploadFile
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List

from app.core.db import get_session
from app.core.ratelimit import rate_limit
from app.auth.dependencies import get_current_active_user
from app.rbac.dependencies import require_permission
from app.users.models import User
from app.core.media_service import MediaUploadService
from app.products.models import Product
from app.products.service import CatalogService
from app.core.permissions import PRODUCT_UPDATE

router = APIRouter()
cloudinary_service = MediaUploadService()


@router.post("/admin/products/{product_id}/images", dependencies=[Depends(rate_limit(10, 60))])
@require_permission(PRODUCT_UPDATE)
async def upload_product_images(
    request: Request,
    product_id: int,
    files: List[UploadFile] = File(...),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Upload product images to Cloudinary.

    Supports multiple image upload (max 10 images).
    Automatically generates thumbnails.
    
    **Rate Limit:** 10 requests per minute (file upload limits)
    
    **Features:**
    - Multiple image upload in single request
    - Automatic thumbnail generation
    - Sets first image as product thumbnail if not set
    - Images stored in Cloudinary CDN
    - Supports formats: JPG, PNG, WebP
    
    **Limits:**
    - Max 10 images per request
    - Max 5 MB per image
    - Supported formats: image/jpeg, image/png, image/webp
    """
    # Verify product exists (P1.2: Use service layer)
    product = await CatalogService.get_product_by_id(db, product_id)

    if not product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Product not found"
        )

    # Upload images
    uploaded_images = await cloudinary_service.upload_multiple_images(files, product_id)

    # Update product thumbnail with first image
    if uploaded_images and not product.thumbnail_url:
        product.thumbnail_url = uploaded_images[0]["thumbnail_url"]
        await db.commit()

    return {
        "message": f"Successfully uploaded {len(uploaded_images)} images",
        "images": uploaded_images,
    }
