"""
Profile API endpoints.
"""

import logging
from fastapi import APIRouter, Depends, HTTPException, status, Request
from typing import List
from sqlalchemy.ext.asyncio import AsyncSession

import app.profiles.models as profile_models
from app.core.db import get_session
from app.auth.dependencies import get_current_user
from app.users.models import User
from app.rbac.dependencies import require_ownership
from app.profiles.dependencies import get_current_user_profile
from app.profiles.services import profile_service
from app.profiles.address_service import address_service
from app.profiles.schemas import (
    AdminProfileResponse,
    AdminProfileUpdate,
    VendorProfileResponse,
    VendorProfileUpdate,
    EmployeeProfileResponse,
    EmployeeSelfProfileUpdate,
    UserProfileResponse,
    UserProfileUpdate,
    AddressResponse,
    AddressCreate,
    AddressUpdate,
    RewardsResponse,
)
from app.profiles.exceptions import ProfileNotFoundError
from app.core.profile_resolver import ProfileType

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/profile", tags=["CUSTOMER - PROFILE"])


_PROFILE_SCHEMAS = (
    (profile_models.AdminProfile, AdminProfileResponse),
    (profile_models.VendorProfile, VendorProfileResponse),
    (profile_models.EmployeeProfile, EmployeeProfileResponse),
    (profile_models.UserProfile, UserProfileResponse),
)


def _serialize_profile(profile, user: User) -> dict:
    """
    Profile response for the right profile type, plus the account email.

    Email lives on the User (users.email), not on the profile tables, so it is
    added here; otherwise the profile page has no email to show.
    """
    for model, schema in _PROFILE_SCHEMAS:
        if isinstance(profile, model):
            return {**schema.model_validate(profile).model_dump(), "email": user.email}
    raise HTTPException(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        detail="Unknown profile type",
    )


async def _profile_payload(profile, user: User, db: AsyncSession) -> dict:
    """Serialized profile; employees also get their company's name for display."""
    data = _serialize_profile(profile, user)
    if isinstance(profile, profile_models.EmployeeProfile):
        data["company_name"] = await profile_service.get_company_name(profile, db)
    return data


@router.get("/me", response_model=None)
async def get_my_profile(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Get the current user's full profile.

    Returns the appropriate profile type based on user_type:
    - AdminProfile for SUPER_ADMIN, ADMIN
    - VendorProfile for VENDOR_ADMIN
    - EmployeeProfile for VENDOR_EMPLOYEE
    - UserProfile for NORMAL_USER

    Open to all authenticated users - no special permissions required.
    """
    try:
        profile = await profile_service.get_profile(current_user, db)

        # Response schema for the profile type, plus the account email
        return await _profile_payload(profile, current_user, db)

    except ProfileNotFoundError as e:
        logger.error(f"Profile not found: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=f"Profile not found for user"
        )
    except Exception as e:
        logger.error(f"Error fetching profile: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to fetch profile",
        )


@router.put("/me", response_model=None)
async def update_my_profile(
    profile_update: dict,  # Accept generic dict, validate based on profile type
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Update the current user's profile.

    Accepts different fields based on profile type.
    Only updates fields that are provided (partial update).

    Open to all authenticated users - no special permissions required.
    """
    try:
        # Validate update data based on profile type
        profile = await profile_service.get_profile(current_user, db)

        if isinstance(profile, profile_models.AdminProfile):
            validated_data = AdminProfileUpdate(**profile_update).model_dump(
                exclude_unset=True
            )
        elif isinstance(profile, profile_models.VendorProfile):
            validated_data = VendorProfileUpdate(**profile_update).model_dump(
                exclude_unset=True
            )
        elif isinstance(profile, profile_models.EmployeeProfile):
            # Only self-editable fields: company, manager, wallet etc. stay admin-managed
            validated_data = EmployeeSelfProfileUpdate(**profile_update).model_dump(
                exclude_unset=True
            )
        elif isinstance(profile, profile_models.UserProfile):
            validated_data = UserProfileUpdate(**profile_update).model_dump(
                exclude_unset=True
            )
        else:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Unknown profile type",
            )

        # Update profile
        updated_profile = await profile_service.update_profile(
            current_user, validated_data, db
        )

        # Response schema for the profile type, plus the account email
        return await _profile_payload(updated_profile, current_user, db)

    except ProfileNotFoundError as e:
        logger.error(f"Profile not found: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Profile not found"
        )
    except Exception as e:
        logger.error(f"Error updating profile: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to update profile: {str(e)}",
        )


# ============================================================================
# ADDRESS MANAGEMENT
# ============================================================================


@router.get("/me/addresses", response_model=List[AddressResponse])
async def get_my_addresses(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Get all saved addresses for the current user.
    
    Open to all authenticated users - no special permissions required.
    """
    return await address_service.get_user_addresses(db, current_user.id)


@router.post(
    "/me/addresses", response_model=AddressResponse, status_code=status.HTTP_201_CREATED
)
async def add_address(
    address_data: AddressCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Add a new address to the user's profile.
    
    Open to all authenticated users - no special permissions required.
    """
    return await address_service.create_address(
        db, current_user.id, address_data.model_dump()
    )


@router.patch("/me/addresses/{address_id}", response_model=AddressResponse)
async def update_address_details(
    address_update: AddressUpdate,
    address: profile_models.Address = Depends(
        require_ownership(profile_models.Address, "address_id")
    ),
    db: AsyncSession = Depends(get_session),
):
    """
    Update an existing address with standardized ownership check.
    
    Ownership is verified by require_ownership - no additional permissions needed.
    """
    for key, value in address_update.model_dump(exclude_unset=True).items():
        setattr(address, key, value)

    await db.commit()
    await db.refresh(address)
    return address


@router.delete("/me/addresses/{address_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_address_item(
    address: profile_models.Address = Depends(
        require_ownership(profile_models.Address, "address_id")
    ),
    db: AsyncSession = Depends(get_session),
):
    """
    Delete an address with standardized ownership check.
    
    Ownership is verified by require_ownership - no additional permissions needed.
    """
    await db.delete(address)
    await db.commit()
    return None


@router.patch("/me/addresses/{address_id}/default", response_model=AddressResponse)
async def set_default_address(
    address: profile_models.Address = Depends(
        require_ownership(profile_models.Address, "address_id")
    ),
    db: AsyncSession = Depends(get_session),
):
    """
    Set an address as the default with standardized ownership check.
    
    Ownership is verified by require_ownership - no additional permissions needed.
    """
    await address_service.set_default(db, address.user_id, address.id)
    return address


@router.get("/me/rewards", response_model=RewardsResponse)
async def get_my_rewards(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Get consolidated rewards dashboard for the current user.
    Includes wallet balance, loyalty points, and active vouchers.
    """
    return await profile_service.get_rewards_dashboard(current_user, db)
