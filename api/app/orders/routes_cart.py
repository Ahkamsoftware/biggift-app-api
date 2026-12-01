"""
Cart Management Routes
======================

Customer-facing shopping cart endpoints.
Manages DRAFT orders before checkout.
"""

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.core.transaction import transactional
from app.core.ratelimit import rate_limit
from app.auth.dependencies import get_current_active_user
from app.users.models import User
from app.orders.cart_service import CartService
from app.orders.schemas import (
    CartResponse,
    CartItemCreate,
    CartItemUpdate,
    CartItemResponse,
    OrderItemRead,
)

router = APIRouter(prefix="/cart", tags=["CUSTOMER - CART"])


@router.get("", response_model=CartResponse)
async def get_my_cart(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """Get current user's active cart (DRAFT order) with formatted prices."""
    cart_service = CartService(db)
    return await cart_service.get_cart_response(current_user.id)


@router.post("/items", response_model=CartItemResponse, dependencies=[Depends(rate_limit(30, 60))])
async def add_item_to_cart(
    item_data: CartItemCreate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """Add a product/variant to the cart with stock validation."""
    async with transactional(db):
        cart_service = CartService(db)
        await cart_service.add_item(
            user_id=current_user.id,
            product_id=item_data.product_id,
            quantity=item_data.quantity,
            variant_id=item_data.variant_id,
            customization_data=item_data.customization_data,
        )
        # Re-fetch full cart response to get formatting and fallbacks
        cart_res = await cart_service.get_cart_response(current_user.id)
        # Find the newly added item (best effort: last item)
        return cart_res.items[-1]


@router.patch("/items/{item_id}", response_model=CartItemResponse, dependencies=[Depends(rate_limit(30, 60))])
async def update_cart_item(
    item_id: int,
    update_data: CartItemUpdate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """Update quantity or customization of a cart item."""
    async with transactional(db):
        cart_service = CartService(db)
        await cart_service.update_item(
            user_id=current_user.id,
            item_id=item_id,
            quantity=update_data.quantity,
            customization_data=update_data.customization_data,
        )
        # Re-fetch to guarantee consistency with the GET response
        cart_res = await cart_service.get_cart_response(current_user.id)
        for item in cart_res.items:
            if item.id == item_id:
                return item
        raise Exception("Item not found after update")


@router.delete("/items/{item_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=[Depends(rate_limit(20, 60))])
async def remove_item_from_cart(
    item_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """Remove an item from the cart."""
    async with transactional(db):
        cart_service = CartService(db)
        await cart_service.remove_item(current_user.id, item_id)
        return None


@router.delete("/clear", status_code=status.HTTP_204_NO_CONTENT, dependencies=[Depends(rate_limit(10, 60))])
async def clear_cart(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """Empty the current user's cart."""
    async with transactional(db):
        cart_service = CartService(db)
        await cart_service.clear_cart(current_user.id)
        return None
