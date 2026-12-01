# """
# Favorites/Wishlist Routes for Profile Module

# Handles user favorites management.
# """

# from typing import List
# from fastapi import APIRouter, Depends, HTTPException, status
# from sqlalchemy.ext.asyncio import AsyncSession
# from sqlalchemy import select
# from sqlalchemy.orm import selectinload
# from app.core.db import get_session
# from app.auth.dependencies import get_current_user
# from app.users.models import User
# from app.wishlists.models import Wishlist, WishlistItem
# from app.wishlists.service import wishlist_service
# from app.wishlists.schemas import WishlistResponse, WishlistItemResponse
# from app.products.models import Product

# router = APIRouter(prefix="/favorites", tags=["CUSTOMER - WISHLIST"])


# @router.get("/", response_model=List[WishlistItemResponse])
# async def get_favorites(
#     current_user: User = Depends(get_current_user),
#     db: AsyncSession = Depends(get_session),
# ):
#     """
#     Get current user's favorite products (wishlist items).
#     """
#     wishlist = await wishlist_service.get_or_create_default(db, current_user.id)

#     result = await db.execute(
#         select(WishlistItem)
#         .where(WishlistItem.wishlist_id == wishlist.id)
#         .options(
#             selectinload(WishlistItem.product).selectinload(Product.images),
#             selectinload(WishlistItem.variant),
#         )
#         .order_by(WishlistItem.added_at.desc())
#     )
#     items = result.scalars().all()

#     # Map ORM objects to Schema manually
#     response_items = []
#     for item in items:
#         response_items.append(
#             WishlistItemResponse(
#                 id=item.id,
#                 product_id=item.product_id,
#                 variant_id=item.variant_id,
#                 added_at=item.added_at,
#                 product_name=item.product.name if item.product else "Unknown Product",
#                 product_thumbnail=(
#                     item.product.images[0].thumbnail_url
#                     or item.product.images[0].image_url
#                     if item.product and item.product.images
#                     else None
#                 ),
#                 variant_name=item.variant.name if item.variant else None,
#                 price=(
#                     float(item.variant.price_offset + item.product.base_price)
#                     if item.variant and item.product
#                     else 0.0
#                 ),
#             )
#         )

#     return response_items


# @router.post("/{product_id}", status_code=status.HTTP_201_CREATED)
# async def add_to_favorites(
#     product_id: int,
#     current_user: User = Depends(get_current_user),
#     db: AsyncSession = Depends(get_session),
# ):
#     """
#     Add a product to favorites.
#     """
#     # Verify product exists
#     product = await db.get(Product, product_id)
#     if not product:
#         raise HTTPException(
#             status_code=status.HTTP_404_NOT_FOUND,
#             detail="Product not found"
#         )

#     wishlist = await wishlist_service.get_or_create_default(db, current_user.id)

#     # Check if already exists
#     existing = await db.execute(
#         select(WishlistItem).where(
#             WishlistItem.wishlist_id == wishlist.id,
#             WishlistItem.product_id == product_id
#         )
#     )
#     if existing.scalar_one_or_none():
#         raise HTTPException(
#             status_code=status.HTTP_400_BAD_REQUEST,
#             detail="Product already in favorites"
#         )

#     # Add to wishlist
#     item = WishlistItem(
#         wishlist_id=wishlist.id,
#         product_id=product_id
#     )
#     db.add(item)
#     await db.commit()

#     return {"message": "Added to favorites", "product_id": product_id}


# @router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
# async def remove_from_favorites(
#     product_id: int,
#     current_user: User = Depends(get_current_user),
#     db: AsyncSession = Depends(get_session),
# ):
#     """
#     Remove a product from favorites.
#     """
#     wishlist = await wishlist_service.get_or_create_default(db, current_user.id)

#     result = await db.execute(
#         select(WishlistItem).where(
#             WishlistItem.wishlist_id == wishlist.id,
#             WishlistItem.product_id == product_id
#         )
#     )
#     item = result.scalar_one_or_none()

#     if not item:
#         raise HTTPException(
#             status_code=status.HTTP_404_NOT_FOUND,
#             detail="Product not in favorites"
#         )

#     await db.delete(item)
#     await db.commit()
