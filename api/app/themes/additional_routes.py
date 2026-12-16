"""
Additional Theme API Routes

Product mapping, kit creation, and workflow endpoints.
"""

from typing import List, Optional
from decimal import Decimal
from fastapi import APIRouter, Depends, HTTPException, status
from app.auth.dependencies import require_user_types
from app.core.db import get_session
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel
from app.auth.dependencies import get_current_user
from app.users.models import User
from app.themes.models import Theme, Kit
from app.themes.schemas import KitResponse
from app.themes.product_mapping_service import ThemeProductMappingService
from app.themes.kit_service import KitSnapshotService
from app.themes.visibility_service import ThemeVisibilityService
from app.orders.models import Order


router = APIRouter(prefix="/themes-management", tags=["ADMIN - THEMES"])


# Product Mapping Schemas


class AddProductRequest(BaseModel):
    product_id: int
    display_order: Optional[int] = None


class RemoveProductRequest(BaseModel):
    product_id: int


class ReorderProductsRequest(BaseModel):
    product_order: List[int]


class ExcludeProductRequest(BaseModel):
    product_id: int


# Product Mapping Endpoints


@router.post(
    "/{theme_id}/products",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_user_types("SUPER_ADMIN", "ADMIN", "VENDOR_ADMIN"))],
)
async def add_product_to_theme(
    theme_id: int,
    request: AddProductRequest,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """Add a product to a theme."""
    stmt = select(Theme).where(Theme.id == theme_id)
    result = await db.execute(stmt)
    theme = result.scalar_one_or_none()

    if not theme:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Theme not found"
        )

    # Check edit permission
    visibility_service = ThemeVisibilityService()
    if not visibility_service.can_edit_theme(theme, current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to edit this theme",
        )

    try:
        mapping_service = ThemeProductMappingService()
        theme_product = await mapping_service.add_product_to_theme(
            db, theme, request.product_id, current_user, request.display_order
        )

        return {
            "message": "Product added to theme",
            "theme_product_id": theme_product.id,
        }
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.delete(
    "/{theme_id}/products/{product_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_user_types("SUPER_ADMIN", "ADMIN", "VENDOR_ADMIN"))],
)
async def remove_product_from_theme(
    theme_id: int,
    product_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """Remove a product from a theme."""
    stmt = select(Theme).where(Theme.id == theme_id)
    result = await db.execute(stmt)
    theme = result.scalar_one_or_none()

    if not theme:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Theme not found"
        )

    # Check edit permission
    visibility_service = ThemeVisibilityService()
    if not visibility_service.can_edit_theme(theme, current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to edit this theme",
        )

    mapping_service = ThemeProductMappingService()
    success = await mapping_service.remove_product_from_theme(db, theme, product_id)

    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Product not found in theme"
        )


@router.post(
    "/{theme_id}/products/reorder",
    dependencies=[Depends(require_user_types("SUPER_ADMIN", "ADMIN", "VENDOR_ADMIN"))],
)
async def reorder_theme_products(
    theme_id: int,
    request: ReorderProductsRequest,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """Reorder products in a theme."""
    stmt = select(Theme).where(Theme.id == theme_id)
    result = await db.execute(stmt)
    theme = result.scalar_one_or_none()

    if not theme:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Theme not found"
        )

    # Check edit permission
    visibility_service = ThemeVisibilityService()
    if not visibility_service.can_edit_theme(theme, current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to edit this theme",
        )

    mapping_service = ThemeProductMappingService()
    await mapping_service.reorder_theme_products(db, theme, request.product_order)

    return {"message": "Products reordered successfully"}


@router.post(
    "/{theme_id}/products/exclude",
    dependencies=[Depends(require_user_types("SUPER_ADMIN", "ADMIN", "VENDOR_ADMIN"))],
)
async def exclude_product_from_theme(
    theme_id: int,
    request: ExcludeProductRequest,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """Exclude a product from a theme (HYBRID mode only)."""
    stmt = select(Theme).where(Theme.id == theme_id)
    result = await db.execute(stmt)
    theme = result.scalar_one_or_none()

    if not theme:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Theme not found"
        )

    # Check edit permission
    visibility_service = ThemeVisibilityService()
    if not visibility_service.can_edit_theme(theme, current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to edit this theme",
        )

    try:
        mapping_service = ThemeProductMappingService()
        theme_product = await mapping_service.exclude_product_from_theme(
            db, theme, request.product_id, current_user
        )

        return {
            "message": "Product excluded from theme",
            "theme_product_id": theme_product.id,
        }
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


# Kit Creation Endpoints


class CreateKitRequest(BaseModel):
    order_id: int
    theme_discount: Optional[Decimal] = Decimal("0.00")


@router.post(
    "/{theme_id}/create-kit",
    response_model=KitResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_kit_from_theme(
    theme_id: int,
    request: CreateKitRequest,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """Create a kit from a theme for an order, snapshotting products and prices."""
    stmt = select(Theme).where(Theme.id == theme_id)
    result = await db.execute(stmt)
    theme = result.scalar_one_or_none()

    if not theme:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Theme not found"
        )

    # Check visibility
    visibility_service = ThemeVisibilityService()
    if not visibility_service.can_view_theme(theme, current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to view this theme",
        )

    # Validate order exists and belongs to user
    stmt = select(Order).where(Order.id == request.order_id)
    result = await db.execute(stmt)
    order = result.scalar_one_or_none()

    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Order not found"
        )

    if order.user_id != current_user.id and current_user.user_type != "ADMIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to modify this order",
        )

    # Create kit
    try:
        kit_service = KitSnapshotService()
        kit = await kit_service.create_kit_from_theme(
            db, theme, order, request.theme_discount or Decimal("0.00")
        )

        return kit
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/kits/{kit_id}", response_model=KitResponse)
async def get_kit(
    kit_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """Get kit details."""
    stmt = select(Kit).where(Kit.id == kit_id)
    result = await db.execute(stmt)
    kit = result.scalar_one_or_none()

    if not kit:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Kit not found"
        )

    # Check permission (kit belongs to user's order)
    stmt = select(Order).where(Order.id == kit.order_id)
    result = await db.execute(stmt)
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Order not found"
        )

    if order.user_id != current_user.id and current_user.user_type != "ADMIN":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have permission to view this kit",
        )

    return kit
