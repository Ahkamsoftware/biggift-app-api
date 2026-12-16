"""
AWS S3 integration for file uploads.
"""

import os
import uuid
import boto3
from typing import Optional, List, Tuple
from fastapi import UploadFile, HTTPException, status
import io
import asyncio
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageOps, UnidentifiedImageError
import base64
from pathlib import Path

from app.core.config import settings

# Thread pool for synchronous blocking operations (Pillow, boto3)
executor = ThreadPoolExecutor(max_workers=10)

def get_s3_client():
    if settings.AWS_S3_ENDPOINT_URL:
        return boto3.client(
            "s3",
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
            region_name=settings.AWS_REGION,
            endpoint_url=settings.AWS_S3_ENDPOINT_URL,
        )
    return boto3.client(
        "s3",
        aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
        aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
        region_name=settings.AWS_REGION,
    )

# ---------------------------------------------------------------------------
# Local development fallback
# ---------------------------------------------------------------------------
# With no AWS credentials and APP_ENV=local, uploads are written to ./media and
# served by the API at /media (see app/main.py). Staging/production always use S3.
LOCAL_MEDIA_DIR = Path(__file__).resolve().parents[2] / "media"
LOCAL_MEDIA_URL = os.getenv("LOCAL_MEDIA_BASE_URL", "http://localhost:8001").rstrip("/") + "/media"


def local_media_enabled() -> bool:
    env = getattr(settings.ENV, "value", settings.ENV)
    return (
        env == "local"
        and not settings.AWS_ACCESS_KEY_ID
        and not os.getenv("AWS_PROFILE")
        and not settings.AWS_S3_ENDPOINT_URL
    )


def _local_path(key: str) -> Path:
    path = (LOCAL_MEDIA_DIR / key.lstrip("/")).resolve()
    if LOCAL_MEDIA_DIR.resolve() not in path.parents:
        raise ValueError("Invalid media key")
    return path


def save_local_media(file_bytes: bytes, key: str) -> str:
    path = _local_path(key)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(file_bytes)
    return f"{LOCAL_MEDIA_URL}/{key.lstrip('/')}"


def delete_local_media(key_or_url: str) -> bool:
    key = key_or_url.split("/media/", 1)[-1] if "/media/" in key_or_url else key_or_url
    try:
        _local_path(key).unlink(missing_ok=True)
        return True
    except Exception as e:
        print(f"Error deleting local media: {e}")
        return False


class InvalidImageError(ValueError):
    """The uploaded bytes are not a readable image (client error, not a server fault)."""


class S3Service:
    """Service for handling file uploads to AWS S3"""

    @staticmethod
    def _upload_to_s3(file_bytes: bytes, key: str, content_type: str) -> dict:
        """Synchronous method to upload to S3 (local disk in development without AWS)."""
        if local_media_enabled():
            return {"url": save_local_media(file_bytes, key), "public_id": key, "size": len(file_bytes)}
        s3 = get_s3_client()
        s3.put_object(
            Bucket=settings.AWS_S3_BUCKET,
            Key=key,
            Body=file_bytes,
            ContentType=content_type,
        )
        url = f"https://{settings.AWS_S3_BUCKET}.s3.{settings.AWS_REGION}.amazonaws.com/{key}"
        if settings.AWS_S3_ENDPOINT_URL:
            # For minio/localstack
            url = f"{settings.AWS_S3_ENDPOINT_URL}/{settings.AWS_S3_BUCKET}/{key}"
            
        return {
            "url": url,
            "public_id": key,
            "size": len(file_bytes)
        }
        
    @staticmethod
    def _delete_from_s3(key: str) -> bool:
        """Synchronous method to delete from S3."""
        if local_media_enabled():
            return delete_local_media(key)
        try:
            s3 = get_s3_client()
            s3.delete_object(Bucket=settings.AWS_S3_BUCKET, Key=key)
            return True
        except Exception as e:
            print(f"Error deleting from S3: {e}")
            return False

    @staticmethod
    def _process_image(file_bytes: bytes, output_format: str = "WEBP", max_width: int = None, max_height: int = None, crop: bool = False, pad: bool = False) -> Tuple[bytes, int, int]:
        """Synchronous method to process images using Pillow."""
        try:
            image = Image.open(io.BytesIO(file_bytes))
            image.load()
        except (UnidentifiedImageError, Image.DecompressionBombError, OSError, SyntaxError) as e:
            raise InvalidImageError("The file is not a valid image or is corrupted.") from e
        try:
            # Convert to RGB if needed (e.g. for WebP or JPEG saving from RGBA)
            if image.mode in ("RGBA", "P"):
                image = image.convert("RGB")
                
            if crop and max_width and max_height:
                image = ImageOps.fit(image, (max_width, max_height), Image.Resampling.LANCZOS)
            elif pad and max_width and max_height:
                image = ImageOps.pad(image, (max_width, max_height), color=(255, 255, 255))
            elif max_width or max_height:
                image.thumbnail((max_width or 10000, max_height or 10000), Image.Resampling.LANCZOS)
                
            out_io = io.BytesIO()
            image.save(out_io, format=output_format, quality=85)
            return out_io.getvalue(), image.width, image.height
        except Exception as e:
            raise Exception(f"Image processing failed: {str(e)}")

    @staticmethod
    def validate_image(file: UploadFile, max_size_mb: int = 10) -> None:
        """Validate uploaded image file."""
        allowed_types = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"]
        if file.content_type not in allowed_types:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid file type. Allowed types: {', '.join(allowed_types)}",
            )
        max_size = max_size_mb * 1024 * 1024
        file.file.seek(0, 2)
        file_size = file.file.tell()
        file.file.seek(0)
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
        output_format: str = "WEBP",
    ) -> dict:
        S3Service.validate_image(file)
        contents = await file.read()
        loop = asyncio.get_event_loop()
        try:
            do_crop = crop == "fill"
            do_pad = crop == "pad"
            
            proc_bytes, out_width, out_height = await loop.run_in_executor(
                executor, S3Service._process_image, contents, output_format, width, height, do_crop, do_pad
            )
            
            # Prevent double extensions
            if public_id.lower().endswith(f".{output_format.lower()}"):
                key = f"{folder}/{public_id}"
            else:
                key = f"{folder}/{public_id}.{output_format.lower()}"
                
            result = await loop.run_in_executor(executor, S3Service._upload_to_s3, proc_bytes, key, f"image/{output_format.lower()}")
            return {
                "url": result["url"],
                "public_id": result["public_id"],
                "width": out_width,
                "height": out_height,
                "format": output_format.lower(),
                "size": result["size"],
            }
        except InvalidImageError as e:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
        except Exception as e:
            raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"S3 generic upload failed: {str(e)}")

    @staticmethod
    async def upload_raw_bytes(
        file_bytes: bytes,
        folder: str,
        public_id: str,
        resource_type: str = "auto",
    ) -> dict:
        loop = asyncio.get_event_loop()
        try:
            import mimetypes
            ext = public_id.rsplit(".", 1)[-1].lower() if "." in public_id else "bin"
            content_type = mimetypes.guess_type(f"file.{ext}")[0] or "application/octet-stream"
            
            key = f"{folder}/{public_id}"
            result = await loop.run_in_executor(executor, S3Service._upload_to_s3, file_bytes, key, content_type)
            return {
                "url": result["url"],
                "public_id": result["public_id"],
                "size": result["size"],
            }
        except Exception as e:
            raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"S3 raw bytes upload failed: {str(e)}")

    @staticmethod
    async def upload_base64(
        base64_data: str, 
        folder: str, 
        public_id: str, 
        width: int = None, 
        height: int = None, 
        crop: str = "limit"
    ) -> dict:
        loop = asyncio.get_event_loop()
        try:
            if "," in base64_data:
                base64_data = base64_data.split(",")[1]
            try:
                raw_bytes = base64.b64decode(base64_data, validate=True)
            except (ValueError, TypeError) as e:
                raise InvalidImageError("Image data is not valid base64.") from e
            
            do_crop = crop == "fill"
            do_pad = crop == "pad"
            
            proc_bytes, out_width, out_height = await loop.run_in_executor(
                executor, S3Service._process_image, raw_bytes, "WEBP", width, height, do_crop, do_pad
            )
            
            if public_id.lower().endswith(".webp"):
                key = f"{folder}/{public_id}"
            else:
                key = f"{folder}/{public_id}.webp"
                
            result = await loop.run_in_executor(executor, S3Service._upload_to_s3, proc_bytes, key, "image/webp")
            return {
                "url": result["url"],
                "public_id": result["public_id"],
            }
        except InvalidImageError as e:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
        except Exception as e:
            raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"S3 base64 upload failed: {str(e)}")

    @staticmethod
    def delete_image(public_id: str) -> bool:
        return S3Service._delete_from_s3(public_id)
