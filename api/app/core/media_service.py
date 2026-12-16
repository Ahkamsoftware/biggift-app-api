"""
Media Service facade for handling image uploads.
Dispatches requests to S3 or Cloudinary based on configuration.
"""

import uuid
from typing import List
from pathlib import Path
from fastapi import UploadFile
from app.core.config import settings, StorageProvider
from app.core.cloudinary_service import CloudinaryService
from app.core.s3_service import S3Service


class MediaUploadService:
    """Facade for file uploads."""

    @staticmethod
    def _get_provider():
        if settings.STORAGE_PROVIDER == StorageProvider.S3:
            return S3Service
        return CloudinaryService

    @staticmethod
    async def upload_product_image(file: UploadFile, product_id: int, folder: str = "products") -> dict:
        clean_filename = Path(file.filename or "unknown").stem
        provider = MediaUploadService._get_provider()
        
        result = await provider.upload_image(
            file=file,
            folder=f"biggift/{folder}",
            public_id=f"product_{product_id}_{clean_filename}",
            width=1200,
            height=1200,
            crop="limit",
            output_format="webp"
        )
        
        if settings.STORAGE_PROVIDER == StorageProvider.S3:
            file.file.seek(0)
            thumb_result = await provider.upload_image(
                file=file,
                folder=f"biggift/{folder}",
                public_id=f"product_{product_id}_thumb_{clean_filename}",
                width=400,
                height=400,
                crop="fill",
                output_format="webp"
            )
            result["thumbnail_url"] = thumb_result["url"]
        else:
            import cloudinary
            result["thumbnail_url"] = cloudinary.CloudinaryImage(result["public_id"]).build_url(
                width=400, height=400, crop="fill", quality="auto", fetch_format="auto"
            )
            
        return result

    @staticmethod
    async def upload_multiple_images(files: List[UploadFile], product_id: int, folder: str = "products") -> List[dict]:
        from fastapi import HTTPException, status
        if len(files) > 10:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Maximum 10 images allowed per upload")
        results = []
        for file in files:
            results.append(await MediaUploadService.upload_product_image(file, product_id, folder))
        return results

    @staticmethod
    def delete_image(public_id: str) -> bool:
        return MediaUploadService._get_provider().delete_image(public_id)

    @staticmethod
    async def upload_theme_thumbnail(file: UploadFile, theme_id: int) -> dict:
        return await MediaUploadService._get_provider().upload_image(
            file=file, folder="biggift/themes/thumbnails", public_id=f"theme_{theme_id}_thumbnail",
            width=800, height=600, crop="fill", output_format="webp"
        )

    @staticmethod
    async def upload_theme_banner(file: UploadFile, theme_id: int) -> dict:
        return await MediaUploadService._get_provider().upload_image(
            file=file, folder="biggift/themes/banners", public_id=f"theme_{theme_id}_banner",
            width=1920, height=600, crop="fill", output_format="webp"
        )

    @staticmethod
    async def upload_category_image(file: UploadFile, category_id: int) -> dict:
        unique_id = uuid.uuid4().hex[:8]
        return await MediaUploadService._get_provider().upload_image(
            file=file, folder="bigwish/categories", public_id=f"category_{category_id}_{unique_id}",
            output_format="webp"
        )

    @staticmethod
    async def upload_catalogue_pdf(file: UploadFile, catalogue_id: int) -> dict:
        from fastapi import HTTPException, status
        if file.content_type != "application/pdf":
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Only PDF files allowed")
        original_filename = Path(file.filename or "unknown").stem
        contents = await file.read()
        # The browser-supplied content type is not proof: check the PDF signature.
        if not contents.lstrip()[:5] == b"%PDF-":
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="File is not a valid PDF")
        return await MediaUploadService._get_provider().upload_raw_bytes(
            file_bytes=contents, folder="biggift/catalogues/pdfs", 
            public_id=f"catalogue_{catalogue_id}_{original_filename}.pdf", resource_type="auto"
        )

    @staticmethod
    async def upload_catalogue_thumbnail(file: UploadFile, catalogue_id: int) -> dict:
        return await MediaUploadService._get_provider().upload_image(
            file=file, folder="biggift/catalogues/thumbnails", public_id=f"catalogue_{catalogue_id}_thumb",
            width=400, height=260, crop="fill", output_format="webp"
        )

    @staticmethod
    async def upload_casestudy_banner(file: UploadFile, study_id: int, is_mobile: bool = False) -> dict:
        width = 800 if is_mobile else 980
        height = 600 if is_mobile else 470
        suffix = "mobile" if is_mobile else "desktop"
        return await MediaUploadService._get_provider().upload_image(
            file=file, folder=f"biggift/casestudies/banners/{suffix}", public_id=f"study_{study_id}_banner_{suffix}",
            width=width, height=height, crop="fill", output_format="webp"
        )

    @staticmethod
    async def upload_casestudy_thumbnail(file: UploadFile, study_id: int) -> dict:
        return await MediaUploadService._get_provider().upload_image(
            file=file, folder="biggift/casestudies/thumbnails", public_id=f"study_{study_id}_thumb",
            width=400, height=260, crop="fill", output_format="webp"
        )

    @staticmethod
    async def upload_banner_image(file: UploadFile, banner_id: int, is_mobile: bool = False) -> dict:
        width = 800 if is_mobile else 1200
        height = 600 if is_mobile else 400
        suffix = "mobile" if is_mobile else "desktop"
        return await MediaUploadService._get_provider().upload_image(
            file=file, folder=f"biggift/banners/{suffix}", public_id=f"banner_{banner_id}_{suffix}",
            width=width, height=height, crop="fill", output_format="webp"
        )

    @staticmethod
    async def upload_blog_image(file: UploadFile, blog_id: int, order: int) -> dict:
        clean_filename = Path(file.filename or "unknown").stem
        return await MediaUploadService._get_provider().upload_image(
            file=file, folder=f"biggift/blogs/{blog_id}", public_id=f"block_{order}_{clean_filename}",
            width=1200, crop="limit", output_format="webp"
        )

    @staticmethod
    async def upload_blog_banner(file: UploadFile, blog_id: int, is_mobile: bool = False) -> dict:
        width = 800 if is_mobile else 1200
        height = 600 if is_mobile else 400
        suffix = "mobile" if is_mobile else "desktop"
        return await MediaUploadService._get_provider().upload_image(
            file=file, folder=f"biggift/blogs/banners/{blog_id}", public_id=f"banner_{suffix}",
            width=width, height=height, crop="fill", output_format="webp"
        )

    @staticmethod
    async def upload_blog_thumbnail(file: UploadFile, blog_id: int) -> dict:
        return await MediaUploadService._get_provider().upload_image(
            file=file, folder=f"biggift/blogs/thumbnails/{blog_id}", public_id="thumbnail",
            width=400, height=400, crop="fill", output_format="webp"
        )

    @staticmethod
    async def upload_admin_profile_image(file: UploadFile, user_id: int) -> dict:
        return await MediaUploadService._get_provider().upload_image(
            file=file, folder="bigwish/admin/profiles", public_id=f"admin_{user_id}_profile",
            width=400, height=400, crop="fill", output_format="webp"
        )

    @staticmethod
    async def upload_vendor_logo(file: UploadFile, vendor_id: int) -> dict:
        return await MediaUploadService._get_provider().upload_image(
            file=file, folder="bigwish/vendors/logos", public_id=f"vendor_{vendor_id}_logo",
            width=216, height=28, crop="pad", output_format="png"
        )

    @staticmethod
    async def upload_product_request_image_base64(base64_data: str, vendor_id: int) -> dict:
        unique_id = uuid.uuid4().hex[:8]
        return await MediaUploadService._get_provider().upload_base64(
            base64_data=base64_data, folder=f"bigwish/product_requests/{vendor_id}", public_id=f"req_{unique_id}",
            width=1200, crop="limit"
        )
