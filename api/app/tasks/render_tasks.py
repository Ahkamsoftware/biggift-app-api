import logging
import asyncio
import io
import uuid
from datetime import datetime
from celery import shared_task
from sqlalchemy import select
from app.core.db import AsyncSessionLocal
from app.core.models import SystemTask, TaskStatus, TaskType
from app.core.storage import storage_service
from app.products.catalogue_service import CataloguePDFService
from app.products.models import Product, ProductStatus
from app.customizations.models import Customization
from app.customizations.proof_service import ProofGenerationService
from app.customizations.enums import CustomizationStatus

logger = logging.getLogger(__name__)

async def _generate_catalogue_async(task_db_id: int, product_ids: list[int], title: str):
    """
    Internal async implementation for catalogue generation.
    """
    async with AsyncSessionLocal() as db:
        task = None
        try:
            # 1. Update task status to PROCESSING
            result = await db.execute(select(SystemTask).where(SystemTask.id == task_db_id))
            task = result.scalar_one_or_none()
            if not task:
                logger.error(f"SystemTask {task_db_id} not found")
                return
            
            task.status = TaskStatus.PROCESSING
            await db.commit()

            # 2. Fetch products
            result = await db.execute(
                select(Product).where(Product.id.in_(product_ids))
            )
            products = list(result.scalars().all())

            if not products:
                task.status = TaskStatus.FAILED
                task.error_message = "No products found for the given IDs"
                await db.commit()
                return

            # 3. Generate PDF
            logger.info(f"Generating PDF for {len(products)} products...")
            pdf_bytes = await CataloguePDFService.generate_catalogue(products, title=title)

            # 4. Upload to storage
            file_name = f"catalogues/BigWish_Catalogue_{uuid.uuid4().hex[:8]}_{datetime.now().strftime('%Y%m%d')}.pdf"
            await storage_service.upload_file(
                file_obj=io.BytesIO(pdf_bytes),
                destination_path=file_name,
                content_type="application/pdf"
            )

            # 5. Get public URL and update task
            # Assuming storage_service.get_public_url exists or we just use the path
            public_url = file_name # Placeholder if not using CDN prefix
            
            task.status = TaskStatus.COMPLETED
            task.result_url = public_url
            await db.commit()
            logger.info(f"Catalogue task {task_db_id} completed successfully")

        except Exception as e:
            logger.error(f"Catalogue generation failed: {e}")
            if task:
                task.status = TaskStatus.FAILED
                task.error_message = str(e)
                await db.commit()
            raise e

@shared_task(name="generate_catalogue_task")
def generate_catalogue_task(task_db_id: int, product_ids: list[int], title: str = "BIGWISH PRODUCT CATALOGUE"):
    """
    Celery task to generate product catalogue PDF.
    """
    loop = asyncio.get_event_loop()
    if loop.is_closed():
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
    
    return loop.run_until_complete(_generate_catalogue_async(task_db_id, product_ids, title))


async def _generate_visual_proof_async(task_db_id: int, customization_id: int):
    """
    Internal async implementation for visual proof generation.
    """
    async with AsyncSessionLocal() as db:
        task = None
        try:
            # 1. Update task status
            result = await db.execute(select(SystemTask).where(SystemTask.id == task_db_id))
            task = result.scalar_one_or_none()
            if task:
                task.status = TaskStatus.PROCESSING
                await db.commit()

            # 2. Fetch customization
            result = await db.execute(
                select(Customization).where(Customization.id == customization_id)
            )
            customization = result.scalar_one_or_none()
            if not customization:
                raise ValueError(f"Customization {customization_id} not found")

            # 3. Generate Proof using service
            proof_service = ProofGenerationService(db)
            proof = await proof_service.generate_proof(customization)

            # 4. Update customization status (it transitions DRAFT -> SUBMITTED -> PENDING_APPROVAL)
            # CustomizationService.submit_customization usually handles this, 
            # but if we are in a task, we need to ensure the final status is set.
            customization.status = CustomizationStatus.PENDING_APPROVAL
            
            # 5. Update task
            if task:
                task.status = TaskStatus.COMPLETED
                task.result_url = proof.proof_file_path
            
            await db.commit()
            logger.info(f"Visual proof task for customization {customization_id} completed")

        except Exception as e:
            logger.error(f"Visual proof generation failed: {e}")
            if task:
                task.status = TaskStatus.FAILED
                task.error_message = str(e)
                await db.commit()
            
            # Also update customization status if it was in flight
            async with AsyncSessionLocal() as db_err:
                res = await db_err.execute(select(Customization).where(Customization.id == customization_id))
                cust = res.scalar_one_or_none()
                if cust:
                    cust.status = CustomizationStatus.PROOF_GENERATION_FAILED
                    await db_err.commit()
            raise e

@shared_task(name="generate_visual_proof_task")
def generate_visual_proof_task(task_db_id: int, customization_id: int):
    """
    Celery task to generate visual proof for a customization.
    """
    loop = asyncio.get_event_loop()
    if loop.is_closed():
        loop = asyncio.new_event_loop()
        asyncio.set_event_loop(loop)
    
    return loop.run_until_complete(_generate_visual_proof_async(task_db_id, customization_id))
