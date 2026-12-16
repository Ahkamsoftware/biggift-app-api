from fastapi import APIRouter, Depends, status, UploadFile, File
from app.auth.dependencies import require_user_types
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.db import get_session
from app.core.dependencies import get_current_active_user
from app.users.models import User
from app.profiles.admin_schemas import AdminProfileResponse, AdminProfileUpdate
from app.profiles.admin_service import AdminProfileService

# Admin-only: other account types got a 422/404 after body validation before this.
router = APIRouter(
    prefix="/profile",
    tags=["Admin Profile"],
    dependencies=[Depends(require_user_types("SUPER_ADMIN", "ADMIN"))],
)


@router.get("", response_model=AdminProfileResponse)
async def get_my_profile(
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Get the current admin's profile.
    """
    profile = await AdminProfileService.get_profile(db, current_user.id)
    # The response schema will pick up email from the object
    profile.email = current_user.email
    return profile


@router.put("", response_model=AdminProfileResponse)
async def update_my_profile(
    data: AdminProfileUpdate,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Update the current admin's profile.
    """
    profile = await AdminProfileService.update_profile(db, current_user.id, data)
    profile.email = current_user.email
    return profile


@router.post("/upload-photo", response_model=AdminProfileResponse)
async def upload_my_photo(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Upload a new profile photo.
    """
    profile = await AdminProfileService.upload_profile_image(db, current_user.id, file)
    profile.email = current_user.email
    return profile
