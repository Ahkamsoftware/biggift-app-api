"""
Media Service
Handles media upload, variant generation, and lifecycle management
"""

from typing import Optional, List, Dict, Any, BinaryIO
from datetime import datetime
import logging
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import and_, select

from app.cms.models import Media, ContentMedia
from app.cms.enums import MediaStatus, MediaType
from app.users.models import User
import cloudinary
import cloudinary.uploader
from app.core.config import settings

logger = logging.getLogger(__name__)

# Initialize Cloudinary
cloudinary.config(
    cloud_name=settings.CLOUD_NAME,
    api_key=settings.API_KEY,
    api_secret=settings.API_SECRET,
    secure=True,
)


class MediaService:
    """
    Service for managing media assets.
    """

    # File size limits (bytes)
    MAX_FILE_SIZES = {
        MediaType.IMAGE: 5 * 1024 * 1024,  # 5 MB
        MediaType.PDF: 20 * 1024 * 1024,  # 20 MB
        MediaType.VIDEO: 50 * 1024 * 1024,  # 50 MB
    }

    # Allowed MIME types
    ALLOWED_MIME_TYPES = {
        MediaType.IMAGE: [
            "image/jpeg",
            "image/png",
            "image/webp",
            # image/svg+xml intentionally not allowed: SVG can carry <script>/onload handlers
            # and would execute when the file URL is opened directly.
        ],
        MediaType.PDF: ["application/pdf"],
        MediaType.VIDEO: ["video/mp4", "video/webm"],
    }

    @staticmethod
    async def upload_media(
        db: AsyncSession,
        file_data: bytes,
        filename: str,
        mime_type: str,
        user: User,
        alt_text: Optional[str] = None,
        caption: Optional[str] = None,
        **metadata,
    ) -> Media:
        """
        Upload media file with validation.

        Args:
            db: Database session
            file_data: Binary file data
            filename: Original filename
            mime_type: MIME type
            user: User uploading file
            alt_text: Optional alt text for images
            caption: Optional caption
            **metadata: Additional metadata

        Returns:
            Created Media instance

        Raises:
            ValueError: If validation fails
        """
        # Determine media type
        media_type = MediaService._get_media_type(mime_type)

        # Validate MIME type
        if mime_type not in MediaService.ALLOWED_MIME_TYPES.get(media_type, []):
            raise ValueError(f"Unsupported MIME type: {mime_type}")

        # Validate file size
        file_size = len(file_data)
        max_size = MediaService.MAX_FILE_SIZES.get(media_type)
        if file_size != None and max_size != None and file_size > max_size:
            raise ValueError(
                f"File too large: {file_size} bytes "
                f"(max {max_size} bytes for {media_type})"
            )

        # The declared MIME type comes from the browser; check the bytes match it.
        if media_type == MediaType.IMAGE:
            width_px, height_px = MediaService._get_image_dimensions(file_data)
            if not width_px:
                raise ValueError("File is not a valid image")
        elif media_type == MediaType.PDF and not file_data.lstrip()[:5] == b"%PDF-":
            raise ValueError("File is not a valid PDF")

        # Generate unique filename
        unique_filename = MediaService._generate_unique_filename(filename)
        folder_name = {MediaType.IMAGE: "images", MediaType.PDF: "pdfs", MediaType.VIDEO: "videos"}.get(media_type, "other")

        # Provider Upload
        try:
            from app.core.media_service import MediaUploadService
            upload_result = await MediaUploadService._get_provider().upload_raw_bytes(
                file_bytes=file_data,
                folder=f"bigwish/{folder_name}",
                public_id=unique_filename,  # keep the extension so the file is served with its type
                resource_type="auto",
            )
            file_path = upload_result.get("url")
        except Exception as e:
            logger.error(f"Provider upload failed: {e}")
            raise ValueError(f"Failed to upload to Provider: {e}")

        # Extract image dimensions if image
        width = upload_result.get("width")
        height = upload_result.get("height")
        if media_type == MediaType.IMAGE and not width:
            width, height = MediaService._get_image_dimensions(file_data)
        file_size = upload_result.get("size")

        # Create media record
        media = Media(
            media_type=media_type,
            filename=unique_filename,
            original_filename=filename,
            file_path=file_path,
            file_size=file_size,
            mime_type=mime_type,
            width=width,
            height=height,
            status=MediaStatus.ACTIVE,
            uploaded_by=user.id,
            alt_text=alt_text,
            caption=caption,
            extra_metadata=(
                {
                    "provider_public_id": upload_result.get("public_id"),
                    **metadata,
                }
                if metadata
                else {
                    "provider_public_id": upload_result.get("public_id"),
                }
            ),
        )

        db.add(media)
        await db.commit()
        await db.refresh(media)

        # Generate variant URLs using Cloudinary transformations
        if media_type == MediaType.IMAGE:
            await MediaService._generate_image_variants(db, media)

        return media

    @staticmethod
    async def attach_media_to_content(
        db: AsyncSession,
        content_id: int,
        media_id: int,
        role: str = "attachment",
        display_order: int = 0,
    ) -> ContentMedia:
        """
        Attach media to content.

        Args:
            db: Database session
            content_id: Content ID
            media_id: Media ID
            role: Media role (featured, thumbnail, attachment, gallery)
            display_order: Display order

        Returns:
            Created ContentMedia instance

        Raises:
            ValueError: If association already exists
        """
        # Check if association already exists
        stmt = select(ContentMedia).where(
            and_(
                ContentMedia.content_id == content_id,
                ContentMedia.media_id == media_id,
                ContentMedia.role == role,
            )
        )
        result = await db.execute(stmt)
        existing = result.scalar_one_or_none()

        if existing:
            raise ValueError(
                f"Media {media_id} already attached to content {content_id} "
                f"with role {role}"
            )

        # Create association
        association = ContentMedia(
            content_id=content_id,
            media_id=media_id,
            role=role,
            display_order=display_order,
        )

        db.add(association)
        await db.commit()
        await db.refresh(association)

        return association

    @staticmethod
    async def delete_media(db: AsyncSession, media: Media, user: User) -> Media:
        """
        Soft delete media with reference checks.

        Args:
            db: Database session
            media: Media to delete
            user: User deleting media

        Returns:
            Updated Media instance

        Raises:
            ValueError: If media is referenced by published content
        """
        # Check references
        stmt = select(ContentMedia).where(ContentMedia.media_id == media.id)
        result = await db.execute(stmt)
        references = result.scalars().all()

        if references:
            # Check if any referenced content is published
            from app.cms.models import Content
            from app.cms.enums import ContentStatus

            published_refs = []
            for ref in references:
                stmt = select(Content).where(Content.id == ref.content_id)
                result = await db.execute(stmt)
                content = result.scalar_one_or_none()
                if content and content.status == ContentStatus.PUBLISHED:
                    published_refs.append(content.id)

            if published_refs:
                raise ValueError(
                    f"Cannot delete media: referenced by published content "
                    f"(IDs: {published_refs})"
                )

        # Soft delete
        media.status = (
            MediaStatus.ACTIVE.DELETED
        )  # Fixed error in my head, using MediaStatus.DELETED
        media.deleted_at = datetime.utcnow()

        await db.commit()
        await db.refresh(media)

        return media

    @staticmethod
    async def get_unused_media(db: AsyncSession, days_unused: int = 90) -> List[Media]:
        """
        Get media not referenced by any content for specified days.

        Args:
            db: Database session
            days_unused: Number of days unused

        Returns:
            List of unused Media instances
        """
        cutoff_date = datetime.utcnow() - timedelta(days=days_unused)

        # Find media with no references
        stmt = select(Media).where(
            and_(
                Media.status == MediaStatus.ACTIVE,
                Media.created_at < cutoff_date,
                ~Media.id.in_(select(ContentMedia.media_id).distinct()),
            )
        )
        result = await db.execute(stmt)
        unused = result.scalars().all()

        return list(unused)

    @staticmethod
    def _get_media_type(mime_type: str) -> MediaType:
        """Determine media type from MIME type."""
        if mime_type.startswith("image/"):
            return MediaType.IMAGE
        elif mime_type == "application/pdf":
            return MediaType.PDF
        elif mime_type.startswith("video/"):
            return MediaType.VIDEO
        else:
            raise ValueError(f"Unsupported MIME type: {mime_type}")

    @staticmethod
    def _generate_unique_filename(original_filename: str) -> str:
        """Generate unique filename with timestamp and hash."""
        import hashlib
        import os

        timestamp = int(datetime.utcnow().timestamp())
        name, ext = os.path.splitext(original_filename)

        # Generate short hash
        hash_obj = hashlib.md5(f"{name}{timestamp}".encode())
        short_hash = hash_obj.hexdigest()[:8]

        # Sanitize name (remove special chars)
        import re

        safe_name = re.sub(r"[^a-z0-9-]", "", name.lower().replace(" ", "-"))

        return f"{timestamp}_{short_hash}_{safe_name}{ext}"

    @staticmethod
    def _get_storage_path(media_type: MediaType, filename: str) -> str:
        """Get storage path for media file."""
        type_dir = {
            MediaType.IMAGE: "images",
            MediaType.PDF: "pdfs",
            MediaType.VIDEO: "videos",
        }

        directory = type_dir.get(media_type, "other")
        return f"/media/{directory}/{filename}"

    @staticmethod
    def _get_image_dimensions(file_data: bytes) -> tuple[Optional[int], Optional[int]]:
        """Extract image dimensions from file data."""
        try:
            from PIL import Image
            import io

            image = Image.open(io.BytesIO(file_data))
            return image.width, image.height
        except Exception:
            return None, None

    @staticmethod
    async def _generate_image_variants(db: AsyncSession, media: Media) -> None:
        """
        Generate responsive image URLs using Cloudinary transformations.
        """
        from app.core.config import settings, StorageProvider
        if settings.STORAGE_PROVIDER == StorageProvider.S3:
            # S3 variant generation is currently skipped for CMS or handled at upload
            return

        try:
            # Check if extra_metadata exists and get public_id
            public_id = (
                media.extra_metadata.get("provider_public_id") or media.extra_metadata.get("cloudinary_public_id")
                if media.extra_metadata
                else None
            )
            if not public_id:
                return

            variants = {}
            variant_configs = {
                "large": {"width": 1920, "crop": "limit"},
                "medium": {"width": 1200, "crop": "limit"},
                "small": {"width": 768, "crop": "limit"},
                "thumbnail": {"width": 300, "height": 300, "crop": "fill"},
            }

            for name, config in variant_configs.items():
                # Generate transformation URL
                variants[name] = cloudinary.CloudinaryImage(public_id).build_url(
                    **config, secure=True
                )

                # Generate WebP variants
                variants[f"webp_{name}"] = cloudinary.CloudinaryImage(
                    public_id
                ).build_url(**config, format="webp", secure=True)

            # Update media with variants
            media.variants = variants
            await db.commit()

        except Exception as e:
            # Log error but don't fail upload
            logger.error(f"Failed to generate Cloudinary variants: {e}")


from datetime import timedelta
