from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.auth.dependencies import get_current_user
from app.users.models import User
from app.wishlists.service import wishlist_service
from app.wishlists.schemas import (
    WishlistResponse,
    WishlistItemResponse,
    WishlistItemCreate,
)

router = APIRouter(prefix="/wishlist", tags=["CUSTOMER - WISHLIST"])


@router.get("/", response_model=WishlistResponse)
async def get_my_wishlist(
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Get current user's wishlist.
    Auto-creates if not exists.
    """
    wishlist = await wishlist_service.get_wishlist_with_items(db, current_user.id)

    # We need to map ORM objects to Schema manually or rely on Pydantic's from_attributes
    # But WishlistItemResponse needs product_name etc. which might be on joined Models.
    # The models relationship loading is done in service.
    # We need a transformation helper because Pydantic might not flatten 'product.name' easily.

    # Let's reconstruct the response to fit Schema
    response_items = []
    for item in wishlist.items:
        response_items.append(
            WishlistItemResponse(
                id=item.id,
                product_id=item.product_id,
                variant_id=item.variant_id,
                added_at=item.added_at,
                product_name=item.product.name if item.product else "Unknown Product",
                product_thumbnail=(
                    item.product.thumbnail_url
                    if item.product and item.product.thumbnail_url
                    else item.product.images[0].image_url
                    if item.product and item.product.images else None
                ),  # Assuming product thumbnail or first image
                variant_name=item.variant.name if item.variant else None,
                price=(
                    float(item.variant.price_offset + item.product.base_price)
                    if item.variant and item.product
                    else float(item.product.base_price) if item.product else 0.0
                ),  # Simplified price logic
            )
        )

    return WishlistResponse(
        id=wishlist.id,
        user_id=wishlist.user_id,
        name=wishlist.name,
        is_public=wishlist.is_public,
        created_at=wishlist.created_at,
        updated_at=wishlist.updated_at,
        items=response_items,
    )


@router.post("/items", status_code=status.HTTP_201_CREATED)
async def add_to_wishlist(
    item_data: WishlistItemCreate,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Add a product (and optional variant) to wishlist.
    """
    await wishlist_service.add_item(
        db, current_user.id, item_data.product_id, item_data.variant_id
    )
    return {"message": "Item added to wishlist"}


@router.delete("/items/{item_id}")
async def remove_from_wishlist(
    item_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Remove an item from wishlist.
    """
    success = await wishlist_service.remove_item(db, current_user.id, item_id)
    if not success:
        raise HTTPException(status_code=404, detail="Item not found")
    return {"message": "Item removed"}


@router.delete("/products/{product_id}")
async def remove_product_from_wishlist(
    product_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Remove all variants of a product from wishlist.
    """
    await wishlist_service.remove_product(db, current_user.id, product_id)
    return {"message": "Product removed from wishlist"}
