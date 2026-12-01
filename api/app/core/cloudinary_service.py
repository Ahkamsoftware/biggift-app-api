"""
Cloudinary integration for image uploads.
"""

import cloudinary
import cloudinary.uploader
from typing import Optional, List
from fastapi import UploadFile, HTTPException, status
import os
from pathlib import Path


from app.core.config import settings

# Configure Cloudinary globally (static methods rely on this)
cloudinary.config(
    cloud_name=settings.CLOUD_NAME,
    api_key=settings.API_KEY,
    api_secret=settings.API_SECRET,
)


class CloudinaryService:
    """Service for handling image uploads to Cloudinary"""

    def __init__(self):
        """Initialize Cloudinary configuration (already handled globally)"""
        pass

    @staticmethod
    def validate_image(file: UploadFile, max_size_mb: int = 10) -> None:
        """
        Validate uploaded image file.

        Args:
            file: Uploaded file
            max_size_mb: Maximum allowed size in MB

        Raises:
            HTTPException: If file is invalid
        """
        # Check file type
        allowed_types = [
            "image/jpeg",
            "image/jpg",
            "image/png",
            "image/webp",
            "image/gif",
        ]
        if file.content_type not in allowed_types:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid file type. Allowed types: {', '.join(allowed_types)}",
            )

        # Check file size
        max_size = max_size_mb * 1024 * 1024  # bytes
        file.file.seek(0, 2)  # Seek to end
        file_size = file.file.tell()
        file.file.seek(0)  # Reset to beginning

        if file_size > max_size:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail=f"File too large. Maximum size: {max_size_mb}MB",
            )

    @staticmethod
    async def upload_image(
        file: UploadFile,
        folder: str,
        public_id: str,
        width: int = None,
        height: int = None,
        crop: str = "limit",
        output_format: str = "auto",
    ) -> dict:
        """Generic image upload to Cloudinary."""
        CloudinaryService.validate_image(file)

        try:
            contents = await file.read()
            
            transformations = [{"quality": "auto"}, {"fetch_format": output_format}]
            if width or height:
                transformations.insert(0, {"width": width, "height": height, "crop": crop})

            result = cloudinary.uploader.upload(
                contents,
                folder=folder,
                public_id=public_id,
                overwrite=True,
                resource_type="image",
                transformation=transformations,
            )
            return {
                "url": result["secure_url"],
                "public_id": result["public_id"],
                "width": result.get("width"),
                "height": result.get("height"),
                "format": result.get("format"),
                "size": result.get("bytes"),
            }
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Cloudinary generic upload failed: {str(e)}",
            )

    @staticmethod
    async def upload_raw_bytes(
        file_bytes: bytes,
        folder: str,
        public_id: str,
        resource_type: str = "auto",
    ) -> dict:
        """Generic raw bytes upload (used by CMS)."""
        try:
            result = cloudinary.uploader.upload(
                file_bytes,
                folder=folder,
                public_id=public_id,
                overwrite=True,
                resource_type=resource_type,
            )
            return {
                "url": result.get("secure_url"),
                "public_id": result.get("public_id"),
                "width": result.get("width"),
                "height": result.get("height"),
                "format": result.get("format"),
                "size": result.get("bytes"),
            }
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Cloudinary raw bytes upload failed: {str(e)}",
            )

    @staticmethod
    async def upload_base64(
        base64_data: str, 
        folder: str, 
        public_id: str, 
        width: int = None, 
        height: int = None, 
        crop: str = "limit"
    ) -> dict:
        try:
            transformations = [{"quality": "auto"}, {"fetch_format": "auto"}]
            if width or height:
                transformations.insert(0, {"width": width, "height": height, "crop": crop})
                
            result = cloudinary.uploader.upload(
                base64_data,
                folder=folder,
                public_id=public_id,
                overwrite=True,
                resource_type="image",
                transformation=transformations,
            )
            return {
                "url": result["secure_url"],
                "public_id": result["public_id"],
            }
        except Exception as e:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Cloudinary base64 upload failed: {str(e)}",
            )

    @staticmethod
    def delete_image(public_id: str) -> bool:
        """Delete image from Cloudinary."""
        try:
            result = cloudinary.uploader.destroy(public_id)
            return result.get("result") == "ok"
        except Exception:
            return False
