from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from fastapi import HTTPException, status, UploadFile
from app.profiles.models import AdminProfile
from app.profiles.admin_schemas import AdminProfileUpdate
from app.core.media_service import MediaUploadService


class AdminProfileService:
    @staticmethod
    async def get_profile(db: AsyncSession, user_id: int) -> AdminProfile:
        """
        Fetch admin profile with user details (email).
        """
        query = select(AdminProfile).where(AdminProfile.user_id == user_id)
        result = await db.execute(query)
        profile = result.scalar_one_or_none()
        print("#" * 30)
        print(profile)
        print("#" * 30)

        if not profile:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND, detail="Admin profile not found"
            )

        return profile

    @staticmethod
    async def update_profile(
        db: AsyncSession, user_id: int, data: AdminProfileUpdate
    ) -> AdminProfile:
        """
        Update admin profile fields.
        """
        profile = await AdminProfileService.get_profile(db, user_id)

        update_data = data.model_dump(exclude_unset=True)

        for field, value in update_data.items():
            setattr(profile, field, value)

        await db.commit()
        await db.refresh(profile)
        return profile

    @staticmethod
    async def upload_profile_image(
        db: AsyncSession, user_id: int, file: UploadFile
    ) -> AdminProfile:
        """
        Upload profile image via Cloudinary and update URL in DB.
        """
        profile = await AdminProfileService.get_profile(db, user_id)

        # Upload to Cloudinary
        upload_result = await MediaUploadService.upload_admin_profile_image(
            file, user_id
        )

        # Update DB
        profile.profile_image_url = upload_result["url"]

        await db.commit()
        await db.refresh(profile)
        return profile
