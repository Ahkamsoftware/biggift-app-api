"""
Storage Service

Handles file storage operations using Cloudinary.
"""

import cloudinary
import cloudinary.uploader
import asyncio
from typing import Optional, Any
from app.core.config import settings, StorageProvider
from functools import partial
from app.core.s3_service import get_s3_client, local_media_enabled, save_local_media, delete_local_media
import boto3

# Configure Cloudinary
cloudinary.config(
    cloud_name=settings.CLOUD_NAME,
    api_key=settings.API_KEY,
    api_secret=settings.API_SECRET,
    secure=True,
)


class StorageService:
    """
    Async wrapper for Cloudinary operations.
    """

    def __init__(self):
        pass

    async def upload_file(
        self,
        file_obj: Any,
        destination_path: str,
        content_type: str = "application/octet-stream",
    ) -> str:
        """
        Upload file to Cloudinary or S3.
        """
        loop = asyncio.get_event_loop()
        try:
            if settings.STORAGE_PROVIDER == StorageProvider.S3 and local_media_enabled():
                contents = file_obj.read() if hasattr(file_obj, "read") else file_obj
                return await loop.run_in_executor(None, save_local_media, contents, destination_path)
            if settings.STORAGE_PROVIDER == StorageProvider.S3:
                s3 = get_s3_client()
                if hasattr(file_obj, "read"):
                    contents = file_obj.read()
                else:
                    contents = file_obj
                    
                def s3_upload():
                    s3.put_object(
                        Bucket=settings.AWS_S3_BUCKET,
                        Key=destination_path,
                        Body=contents,
                        ContentType=content_type,
                    )
                    if settings.AWS_S3_ENDPOINT_URL:
                        return f"{settings.AWS_S3_ENDPOINT_URL}/{settings.AWS_S3_BUCKET}/{destination_path}"
                    return f"https://{settings.AWS_S3_BUCKET}.s3.{settings.AWS_REGION}.amazonaws.com/{destination_path}"
                    
                url = await loop.run_in_executor(None, s3_upload)
                return url
            else:
                # Run blocking upload in thread pool
                result = await loop.run_in_executor(
                    None,
                    partial(
                        cloudinary.uploader.upload,
                        file_obj,
                        public_id=destination_path.rsplit(".", 1)[0],
                        folder="bigwish/general",
                        resource_type="auto",
                    ),
                )
                return result.get("secure_url")
        except Exception as e:
            print(f"Upload failed: {e}")
            raise Exception(f"Failed to upload file: {str(e)}")

    async def generate_presigned_url(
        self, path: str, expiration: int = 3600, operation: str = "get_object"
    ) -> str:
        """
        Return the secure URL for Cloudinary assets.
        (Cloudinary URLs are already secure/accessible if public or if configured).
        """
        # For Cloudinary, we often just use the stored secure_url.
        # This is a compatibility wrapper.
        return path

    async def delete_file(self, path: str) -> bool:
        """
        Delete file from Cloudinary or S3.
        """
        loop = asyncio.get_event_loop()
        try:
            if settings.STORAGE_PROVIDER == StorageProvider.S3 and local_media_enabled():
                return await loop.run_in_executor(None, delete_local_media, path)
            if settings.STORAGE_PROVIDER == StorageProvider.S3:
                s3 = get_s3_client()
                
                def s3_delete():
                    # For S3, path could be the url or the key. If it's the url, we extract the key.
                    key = path
                    if f"{settings.AWS_S3_BUCKET}.s3" in path or settings.AWS_S3_ENDPOINT_URL and settings.AWS_S3_BUCKET in path:
                        key = path.split(f"/{settings.AWS_S3_BUCKET}/")[-1] if settings.AWS_S3_ENDPOINT_URL else path.split(".com/")[-1]
                    s3.delete_object(Bucket=settings.AWS_S3_BUCKET, Key=key)
                
                await loop.run_in_executor(None, s3_delete)
                return True
            else:
                # Extracts public_id from URL or path
                public_id = path.split("/")[-1].rsplit(".", 1)[0]
                await loop.run_in_executor(
                    None,
                    partial(cloudinary.uploader.destroy, public_id),
                )
                return True
        except Exception as e:
            print(f"Delete failed: {e}")
            return False

    async def read_file(self, path: str) -> bytes:
        """
        Read file content (generic download).
        """
        import requests

        loop = asyncio.get_event_loop()
        try:
            response = await loop.run_in_executor(None, requests.get, path)
            response.raise_for_status()
            return response.content
        except Exception as e:
            print(f"Cloudinary Read (download) failed: {e}")
            raise Exception(f"Failed to read file: {str(e)}")


# Singleton instance
storage_service = StorageService()
