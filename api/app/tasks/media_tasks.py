import logging
import asyncio
from celery import shared_task
from sqlalchemy import select, and_
from app.core.db import AsyncSessionLocal
from app.core.media_service import MediaUploadService
from app.products.models import Product, ProductImage
from app.products.enums import ProductStatus
from app.cms.models import Media
from app.cms.enums import MediaStatus

logger = logging.getLogger(__name__)

async def _cleanup_orphaned_media_async():
    """
    Async implementation of Cloudinary media cleanup.
    Identifies images associated with archived or discontinued products
    and deletes them from Cloudinary storage.
    """
    async with AsyncSessionLocal() as db:
        try:
            # 1. Cleanup Product Images for Archived/Discontinued products
            # We fetch images that still have a public_id (not yet deleted from Cloudinary)
            product_img_query = (
                select(ProductImage)
                .join(Product)
                .where(
                    and_(
                        Product.status.in_([ProductStatus.ARCHIVED, ProductStatus.DISCONTINUED]),
                        ProductImage.public_id.is_not(None)
                    )
                )
                .limit(100)
            )
            result = await db.execute(product_img_query)
            orphaned_product_imgs = result.scalars().all()

            deleted_count = 0
            for img in orphaned_product_imgs:
                if img.public_id:
                    # Sync call to Cloudinary (it uses requests/urllib internally)
                    success = MediaUploadService.delete_image(img.public_id)
                    if success:
                        logger.info(f"Deleted Cloudinary asset {img.public_id} for Product {img.product_id}")
                        # After successful Cloudinary deletion, we can hard delete the record 
                        # or set public_id to None to mark it as cleaned.
                        # Hard deleting here as the product is already archived/discontinued.
                        await db.delete(img)
                        deleted_count += 1
                    else:
                        logger.warning(f"Failed to delete Cloudinary asset {img.public_id}")

            # 2. Cleanup CMS Media marked as DELETED
            # Fetch CMS Media records where status is DELETED
            cms_media_query = (
                select(Media)
                .where(Media.status == MediaStatus.DELETED)
                .limit(100)
            )
            result = await db.execute(cms_media_query)
            deleted_cms_media = result.scalars().all()

            for media in deleted_cms_media:
                # Attempt to find public_id in extra_metadata (common pattern for Cloudinary in CMS)
                public_id = None
                if media.extra_metadata and isinstance(media.extra_metadata, dict):
                    public_id = media.extra_metadata.get("public_id")
                
                if public_id:
                    if MediaUploadService.delete_image(public_id):
                        logger.info(f"Deleted Cloudinary asset {public_id} for CMS Media {media.id}")
                        await db.delete(media)
                        deleted_count += 1
                else:
                    # If no Cloudinary public_id, just delete the record from DB
                    logger.info(f"Hard deleting CMS Media record {media.id} with no Cloudinary asset")
                    await db.delete(media)
                    deleted_count += 1

            await db.commit()
            return deleted_count

        except Exception as e:
            logger.error(f"Failed media cleanup: {e}")
            await db.rollback()
            raise e

@shared_task(name="cleanup_orphaned_media")
def cleanup_orphaned_media_task():
    """
    Celery task to cleanup orphaned Cloudinary assets.
    Runs periodically to ensure storage efficiency.
    """
    logger.info("Starting Cloudinary media cleanup task...")
    
    # Run the async code in the sync shared_task context
    try:
        loop = asyncio.get_event_loop()
    except RuntimeError:
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)

    count = loop.run_until_complete(_cleanup_orphaned_media_async())
    
    return f"Successfully cleaned up {count} media assets."
