"""
Branding Area Admin Routes

Admin endpoints for managing product branding areas (customization zones).
"""

from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from typing import List

from app.core.db import get_session
from app.auth.dependencies import get_current_active_user
from app.rbac.dependencies import require_permission
from app.users.models import User
from app.customizations.models import BrandingArea
from app.customizations.schemas import (
    BrandingAreaCreate,
    BrandingAreaUpdate,
    BrandingAreaResponse,
)
from app.customizations.enums import PriceImpactType
from app.core.permissions import PRODUCT_UPDATE
from app.products.models import Product

router = APIRouter(prefix="/admin/branding-areas", tags=["Admin - Branding Areas"])


@router.post(
    "/products/{product_id}/branding-areas",
    response_model=BrandingAreaResponse,
    status_code=status.HTTP_201_CREATED,
)
@require_permission(PRODUCT_UPDATE)
async def create_branding_area(
    product_id: int,
    area_data: BrandingAreaCreate,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Create a new branding area for a product.

    Defines where and how a product can be customized.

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

    # Check if area_identifier already exists for this product
    result = await db.execute(
        select(BrandingArea).where(
            and_(
                BrandingArea.product_id == product_id,
                BrandingArea.area_identifier == area_data.area_identifier,
            )
        )
    )
    existing = result.scalar_one_or_none()

    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Branding area with identifier '{area_data.area_identifier}' already exists for this product",
        )

    # Validate price_impact_type
    try:
        price_impact_type_enum = PriceImpactType[area_data.price_impact_type.upper()]
    except KeyError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid price_impact_type. Must be one of: {[e.name for e in PriceImpactType]}",
        )

    # Create branding area
    branding_area = BrandingArea(
        product_id=product_id,
        area_identifier=area_data.area_identifier,
        area_display_name=area_data.area_display_name,
        area_description=area_data.area_description,
        allowed_content_type=area_data.allowed_content_type,
        price_impact_type=price_impact_type_enum,
        price_impact_value=area_data.price_impact_value,
        max_width_cm=area_data.max_width_cm,
        max_height_cm=area_data.max_height_cm,
        allowed_file_formats=area_data.allowed_file_formats,
        max_file_size_mb=area_data.max_file_size_mb,
        min_resolution_dpi=area_data.min_resolution_dpi,
        max_text_length=area_data.max_text_length,
        allowed_fonts=area_data.allowed_fonts,
        placement_rules=area_data.placement_rules,
        is_active=area_data.is_active,
    )

    db.add(branding_area)
    await db.commit()
    await db.refresh(branding_area)

    return branding_area


@router.get(
    "/products/{product_id}/branding-areas",
    response_model=List[BrandingAreaResponse],
)
async def list_branding_areas(
    product_id: int,
    include_inactive: bool = False,
    db: AsyncSession = Depends(get_session),
):
    """
    List all branding areas for a product.

    Public endpoint - used by customers to see customization options.
    """
    query = select(BrandingArea).where(BrandingArea.product_id == product_id)

    if not include_inactive:
        query = query.where(BrandingArea.is_active == True)

    result = await db.execute(query.order_by(BrandingArea.id))
    branding_areas = result.scalars().all()

    return list(branding_areas)


@router.get(
    "/{area_id}",
    response_model=BrandingAreaResponse,
)
async def get_branding_area(
    area_id: int,
    db: AsyncSession = Depends(get_session),
):
    """
    Get a specific branding area by ID.
    """
    result = await db.execute(select(BrandingArea).where(BrandingArea.id == area_id))
    branding_area = result.scalar_one_or_none()

    if not branding_area:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Branding area with id {area_id} not found",
        )

    return branding_area


@router.patch(
    "/{area_id}",
    response_model=BrandingAreaResponse,
)
@require_permission(PRODUCT_UPDATE)
async def update_branding_area(
    area_id: int,
    area_data: BrandingAreaUpdate,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Update a branding area.

    Note: Changing pricing or constraints may affect existing orders.
    Consider versioning for significant changes.

    Requires: PRODUCT_UPDATE permission
    """
    result = await db.execute(select(BrandingArea).where(BrandingArea.id == area_id))
    branding_area = result.scalar_one_or_none()

    if not branding_area:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Branding area with id {area_id} not found",
        )

    # Update fields
    update_data = area_data.model_dump(exclude_unset=True)

    # Handle price_impact_type conversion
    if "price_impact_type" in update_data and update_data["price_impact_type"]:
        try:
            update_data["price_impact_type"] = PriceImpactType[
                update_data["price_impact_type"].upper()
            ]
        except KeyError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid price_impact_type. Must be one of: {[e.name for e in PriceImpactType]}",
            )

    for field, value in update_data.items():
        setattr(branding_area, field, value)

    # Increment version if pricing or constraints changed
    if any(
        key in update_data
        for key in [
            "price_impact_type",
            "price_impact_value",
            "max_width_cm",
            "max_height_cm",
        ]
    ):
        branding_area.version += 1

    await db.commit()
    await db.refresh(branding_area)

    return branding_area


@router.delete(
    "/{area_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
@require_permission(PRODUCT_UPDATE)
async def delete_branding_area(
    area_id: int,
    request: Request,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Delete (deactivate) a branding area.

    Soft delete - sets is_active to False.
    Existing customizations using this area remain valid.

    Requires: PRODUCT_UPDATE permission
    """
    result = await db.execute(select(BrandingArea).where(BrandingArea.id == area_id))
    branding_area = result.scalar_one_or_none()

    if not branding_area:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Branding area with id {area_id} not found",
        )

    branding_area.is_active = False
    await db.commit()

    return None
