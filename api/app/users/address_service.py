from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List, Optional

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List, Optional

from app.profiles.models import Address
from app.users.schemas_address import AddressCreate, AddressUpdate


class AddressService:
    async def get_user_addresses(
        self, db: AsyncSession, user_id: int
    ) -> List[Address]:
        stmt = select(Address).where(Address.user_id == user_id)
        result = await db.execute(stmt)
        return list(result.scalars().all())

    async def get_address(
        self, db: AsyncSession, user_id: int, address_id: int
    ) -> Optional[Address]:
        stmt = select(Address).where(
            Address.id == address_id, Address.user_id == user_id
        )
        result = await db.execute(stmt)
        return result.scalar_one_or_none()

    async def create_address(
        self, db: AsyncSession, user_id: int, data: AddressCreate
    ) -> Address:
        address = Address(user_id=user_id, **data.model_dump())

        if address.is_default:
            await self._unset_defaults(db, user_id)

        db.add(address)
        await db.commit()
        await db.refresh(address)
        return address

    async def update_address(
        self, db: AsyncSession, user_id: int, address_id: int, data: AddressUpdate
    ) -> Optional[Address]:
        address = await self.get_address(db, user_id, address_id)
        if not address:
            return None

        update_data = data.model_dump(exclude_unset=True)

        if update_data.get("is_default"):
            await self._unset_defaults(db, user_id, exclude_id=address_id)

        for key, value in update_data.items():
            setattr(address, key, value)

        db.add(address)
        await db.commit()
        await db.refresh(address)
        return address

    async def delete_address(
        self, db: AsyncSession, user_id: int, address_id: int
    ) -> bool:
        address = await self.get_address(db, user_id, address_id)
        if not address:
            return False

        await db.delete(address)
        await db.commit()
        return True

    async def _unset_defaults(
        self, db: AsyncSession, user_id: int, exclude_id: int | None = None
    ):
        """
        Helper to unset is_default for other addresses.
        """
        stmt = (
            update(Address)
            .where(Address.user_id == user_id)
            .values(is_default=False)
        )
        if exclude_id:
            stmt = stmt.where(Address.id != exclude_id)
        await db.execute(stmt)


address_service = AddressService()
