from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.auth.dependencies import get_current_user
from app.users.models import User
from app.users.address_service import address_service
from app.users.schemas_address import AddressCreate, AddressUpdate, AddressResponse

router = APIRouter(prefix="/addresses", tags=["CUSTOMER - PROFILE"])


@router.get("/", response_model=List[AddressResponse])
async def list_my_addresses(
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    List current user's addresses.
    """
    return await address_service.get_user_addresses(db, current_user.id)


@router.post("/", response_model=AddressResponse, status_code=status.HTTP_201_CREATED)
async def create_address(
    data: AddressCreate,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Add a new address.
    """
    return await address_service.create_address(db, current_user.id, data)


@router.put("/{address_id}", response_model=AddressResponse)
async def update_address(
    address_id: int,
    data: AddressUpdate,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Update an address.
    """
    address = await address_service.update_address(
        db, current_user.id, address_id, data
    )
    if not address:
        raise HTTPException(status_code=404, detail="Address not found")
    return address


@router.delete("/{address_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_address(
    address_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Delete an address.
    """
    success = await address_service.delete_address(db, current_user.id, address_id)
    if not success:
        raise HTTPException(status_code=404, detail="Address not found")
    return None
