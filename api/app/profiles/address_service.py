from typing import List, Optional, Dict, Any
from sqlalchemy import select, update, and_
from sqlalchemy.ext.asyncio import AsyncSession
from app.profiles.models import Address


class AddressService:
    @staticmethod
    async def get_user_addresses(db: AsyncSession, user_id: int) -> List[Address]:
        """Fetch all addresses for a user."""
        result = await db.execute(
            select(Address)
            .where(Address.user_id == user_id)
            .order_by(Address.is_default.desc(), Address.created_at.desc())
        )
        return list(result.scalars().all())

    @staticmethod
    async def get_address(
        db: AsyncSession, user_id: int, address_id: int
    ) -> Optional[Address]:
        """Fetch a specific address and verify ownership."""
        result = await db.execute(
            select(Address).where(
                and_(Address.id == address_id, Address.user_id == user_id)
            )
        )
        return result.scalar_one_or_none()

    @staticmethod
    async def create_address(
        db: AsyncSession, user_id: int, address_data: Dict[str, Any]
    ) -> Address:
        """Create a new address. If marked as default, unset others."""
        is_default = address_data.get("is_default", False)

        # Check if first address
        existing_res = await db.execute(
            select(Address.id).where(Address.user_id == user_id).limit(1)
        )
        is_first = existing_res.scalar_one_or_none() is None

        if is_first:
            is_default = True
            address_data["is_default"] = True

        if is_default and not is_first:
            await AddressService._unset_all_defaults(db, user_id)

        address = Address(user_id=user_id, **address_data)
        db.add(address)
        await db.commit()
        await db.refresh(address)
        return address

    @staticmethod
    async def update_address(
        db: AsyncSession, user_id: int, address_id: int, update_data: Dict[str, Any]
    ) -> Optional[Address]:
        """Update an address. If is_default changed to true, unset others."""
        address = await AddressService.get_address(db, user_id, address_id)
        if not address:
            return None

        if update_data.get("is_default") is True:
            await AddressService._unset_all_defaults(db, user_id)

        for key, value in update_data.items():
            setattr(address, key, value)

        await db.commit()
        await db.refresh(address)
        return address

    @staticmethod
    async def delete_address(db: AsyncSession, user_id: int, address_id: int) -> bool:
        """Delete an address. If it was default, assign default to another if available."""
        address = await AddressService.get_address(db, user_id, address_id)
        if not address:
            return False

        was_default = address.is_default
        await db.delete(address)

        if was_default:
            # Try to make another address default
            result = await db.execute(
                select(Address).where(Address.user_id == user_id).limit(1)
            )
            another = result.scalar_one_or_none()
            if another:
                another.is_default = True

        await db.commit()
        return True

    @staticmethod
    async def set_default(
        db: AsyncSession, user_id: int, address_id: int
    ) -> Optional[Address]:
        """Set an address as default and unset others."""
        address = await AddressService.get_address(db, user_id, address_id)
        if not address:
            return None

        await AddressService._unset_all_defaults(db, user_id)

        address.is_default = True
        await db.commit()
        await db.refresh(address)
        return address

    @staticmethod
    async def _unset_all_defaults(db: AsyncSession, user_id: int):
        """Internal helper to unset is_default for all user addresses."""
        await db.execute(
            update(Address).where(Address.user_id == user_id).values(is_default=False)
        )


address_service = AddressService()
