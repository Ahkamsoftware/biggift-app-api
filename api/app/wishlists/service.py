from sqlalchemy import select, delete
from sqlalchemy.orm import Session
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException

from app.wishlists.models import Wishlist, WishlistItem
from app.products.models import Product, ProductVariant


class WishlistService:
    async def get_or_create_default(self, db: AsyncSession, user_id: int) -> Wishlist:
        """
        Get existing wishlist or create a new default one.
        """
        stmt = select(Wishlist).where(Wishlist.user_id == user_id).limit(1)
        result = await db.execute(stmt)
        wishlist = result.scalar_one_or_none()

        if not wishlist:
            wishlist = Wishlist(user_id=user_id, name="My Wishlist", is_public=False)
            db.add(wishlist)
            await db.commit()
            await db.refresh(wishlist)

        return wishlist

    async def get_wishlist_with_items(self, db: AsyncSession, user_id: int) -> Wishlist:
        """
        Get wishlist with loaded items (OPTIMIZED - No N+1 queries).
        
        Query Strategy:
        - Query 1: Wishlist + items (selectinload)
        - Query 2: Products + images (nested selectinload)
        - Query 3: Variants (selectinload)
        Total: 3 queries regardless of item count (Previously: 1 + 2N queries)
        """
        from sqlalchemy.orm import selectinload

        stmt = select(Wishlist).where(Wishlist.user_id == user_id).limit(1)
        stmt = stmt.options(
            # Eager load items → products → images (3-level cascade)
            selectinload(Wishlist.items)
            .selectinload(WishlistItem.product)
            .selectinload(Product.images),  # 🔧 FIX: Eager load images to prevent N+1
            # Eager load variants
            selectinload(Wishlist.items).selectinload(WishlistItem.variant),
        )

        result = await db.execute(stmt)
        wishlist = result.scalar_one_or_none()

        if not wishlist:
            # Create an empty one, then load it again with its items: the freshly
            # created object has no items loaded, and lazy-loading them in async
            # code fails (MissingGreenlet → 500 on a user's first wishlist visit).
            await self.get_or_create_default(db, user_id)
            result = await db.execute(stmt)
            wishlist = result.scalar_one()

        return wishlist

    async def add_item(
        self,
        db: AsyncSession,
        user_id: int,
        product_id: int,
        variant_id: int | None = None,
    ) -> WishlistItem:
        """
        Add item to wishlist. checks uniqueness.
        """
        wishlist = await self.get_or_create_default(db, user_id)

        # Check if already exists
        stmt = select(WishlistItem).where(
            WishlistItem.wishlist_id == wishlist.id,
            WishlistItem.product_id == product_id,
            WishlistItem.variant_id == variant_id,
        )
        existing = (await db.execute(stmt)).scalar_one_or_none()
        if existing:
            return existing

        # Create new item
        item = WishlistItem(
            wishlist_id=wishlist.id, product_id=product_id, variant_id=variant_id
        )
        db.add(item)
        await db.commit()
        await db.refresh(item)
        return item

    async def remove_item(self, db: AsyncSession, user_id: int, item_id: int) -> bool:
        """
        Remove item from wishlist.
        """
        wishlist = await self.get_or_create_default(db, user_id)

        stmt = select(WishlistItem).where(
            WishlistItem.id == item_id, WishlistItem.wishlist_id == wishlist.id
        )
        item = (await db.execute(stmt)).scalar_one_or_none()

        if item:
            await db.delete(item)
            await db.commit()
            return True
        return False

    async def remove_product(
        self, db: AsyncSession, user_id: int, product_id: int
    ) -> bool:
        """
        Remove all variants of a product from wishlist.
        """
        wishlist = await self.get_or_create_default(db, user_id)

        stmt = delete(WishlistItem).where(
            WishlistItem.wishlist_id == wishlist.id,
            WishlistItem.product_id == product_id,
        )
        await db.execute(stmt)
        await db.commit()
        return True


wishlist_service = WishlistService()
