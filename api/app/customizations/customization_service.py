"""
Customization Service

Main business logic service for customization system.
Orchestrates validation, proof generation, and state management.

ASYNC Implementation.
"""

from datetime import datetime
from decimal import Decimal
from typing import Optional, Tuple
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.customizations.models import (
    Customization,
    BrandingArea,
    VisualProof,
)
from app.customizations.enums import (
    ContentType,
    CustomizationStatus,
)
from app.customizations.validation_service import (
    CustomizationValidator,
    ValidationError,
)
from app.customizations.proof_service import (
    ProofGenerationService,
    ProofGenerationError,
)
from app.customizations.audit_service import CustomizationAuditService
from app.products.models import Product
from app.core.models import SystemTask, TaskStatus, TaskType

from app.orders.models import Order, OrderItem
from app.notifications.service import notification_service
from app.core.config import settings


class CustomizationError(Exception):
    """Raised when customization operation fails."""

    pass


class CustomizationService:
    """
    Main customization business logic service.

    Orchestrates the entire customization lifecycle.
    """

    def __init__(self, db: AsyncSession):
        self.db = db
        self.validator = CustomizationValidator()
        self.proof_service = ProofGenerationService(db)
        self.audit_service = CustomizationAuditService(db)

    async def create_customization_draft(
        self,
        order_id: int,
        order_item_id: int,
        branding_area_id: int,
        content_type: ContentType,
        user_id: int,
        user_role: str,
        user_ip: str,
    ) -> Customization:
        """
        Create customization draft.
        """
        try:
            # Get order
            result = await self.db.execute(select(Order).where(Order.id == order_id))
            order = result.scalar_one_or_none()
            if not order:
                raise CustomizationError(f"Order {order_id} not found")

            # Get order item
            result = await self.db.execute(
                select(OrderItem).where(
                    OrderItem.id == order_item_id, OrderItem.order_id == order_id
                )
            )
            order_item = result.scalar_one_or_none()
            if not order_item:
                raise CustomizationError(f"Order item {order_item_id} not found")

            # Get product
            result = await self.db.execute(
                select(Product).where(Product.id == order_item.product_id)
            )
            product = result.scalar_one_or_none()
            if not product:
                raise CustomizationError("Product not found")

            if not product.is_customizable:
                raise CustomizationError("Product is not customizable")

            # Validate branding area (Note: passed db needs to be handled by validator if it does queries)
            # CustomizationValidator.validate_branding_area needs to be async or take a result
            branding_area = await self.validator.validate_branding_area(
                self.db, branding_area_id, product.id
            )

            # VENDOR CURATION CHECK (Security Fix: Prevent Branding Area Leakage)
            if user_role == "VENDOR_EMPLOYEE":
                from app.products.enums import ProductVisibility
                if product.product_visibility == ProductVisibility.VENDOR:
                    from app.products.product_visibility_service import ProductVisibilityService
                    if not order.vendor_id:
                         raise CustomizationError("Vendor employee order must have a vendor_id")
                    
                    is_curated = await ProductVisibilityService.is_vendor_curated_for_product(
                        self.db, vendor_id=order.vendor_id, product_id=product.id
                    )
                    if not is_curated:
                        raise CustomizationError(
                            f"Product {product.name} is not available for your organization."
                        )

            # Validate content type
            self.validator.validate_content_type(branding_area, content_type)

            # Create draft
            customization = Customization(
                order_id=order_id,
                order_item_id=order_item_id,
                branding_area_id=branding_area_id,
                branding_area_version=branding_area.version,
                content_type=content_type,
                status=CustomizationStatus.DRAFT,
                version=1,
            )

            self.db.add(customization)
            await self.db.commit()
            await self.db.refresh(customization)

            # Log creation
            await self.audit_service.log_event(
                customization_id=customization.id,
                event_type="CREATED",
                event_description=f"Customization draft created for order {order_id}",
                actor_user_id=user_id,
                actor_role=user_role,
                actor_ip_address=user_ip,
                new_status=CustomizationStatus.DRAFT,
            )

            return customization

        except ValidationError as e:
            raise CustomizationError(f"Validation failed: {e.message}")
        except Exception as e:
            await self.db.rollback()
            raise CustomizationError(f"Failed to create customization: {str(e)}")

    async def update_customization_draft(
        self,
        customization_id: int,
        logo_file_path: Optional[str] = None,
        logo_file_name: Optional[str] = None,
        logo_file_size_bytes: Optional[int] = None,
        logo_file_format: Optional[str] = None,
        logo_file_hash: Optional[str] = None,
        text_content: Optional[str] = None,
        text_font: Optional[str] = None,
        text_color: Optional[str] = None,
        placement_data: Optional[dict] = None,
        logo_width_px: Optional[int] = None,
        logo_height_px: Optional[int] = None,
        logo_dpi: Optional[int] = None,
        user_id: Optional[int] = None,
        user_role: Optional[str] = None,
        user_ip: Optional[str] = None,
    ) -> Customization:
        """
        Update customization draft.
        """
        try:
            # Get customization
            result = await self.db.execute(
                select(Customization).where(Customization.id == customization_id)
            )
            customization = result.scalar_one_or_none()

            if not customization:
                raise CustomizationError(f"Customization {customization_id} not found")

            # Validate status
            if customization.status != CustomizationStatus.DRAFT:
                raise CustomizationError(
                    f"Cannot update customization in status {customization.status.value}"
                )

            # Get branding area
            result = await self.db.execute(
                select(BrandingArea).where(
                    BrandingArea.id == customization.branding_area_id
                )
            )
            branding_area = result.scalar_one_or_none()

            if not branding_area:
                # Should not happen if foreign key valid
                raise CustomizationError("Branding area not found")

            # Validate and update logo data
            if logo_file_path:
                # Validate file format
                if logo_file_format:
                    format_enum = self.validator.validate_file_format(
                        branding_area, logo_file_format
                    )
                    customization.logo_file_format = format_enum

                    customization.logo_file_size_bytes = logo_file_size_bytes

                # Validate dimensions/resolution
                if logo_width_px and logo_height_px:
                    self.validator.validate_image_resolution(
                        branding_area, logo_width_px, logo_height_px, logo_dpi
                    )

                customization.logo_file_path = logo_file_path
                customization.logo_file_name = logo_file_name
                customization.logo_file_hash = logo_file_hash

            # Validate and update text data
            if text_content:
                self.validator.validate_text_content(branding_area, text_content)
                customization.text_content = text_content

                if text_font:
                    self.validator.validate_text_font(branding_area, text_font)
                    customization.text_font = text_font

                if text_color:
                    self.validator.validate_color(text_color)
                    customization.text_color = text_color

            # Update placement data
            if placement_data:
                customization.placement_data = placement_data

            await self.db.commit()
            await self.db.refresh(customization)

            # Log update
            await self.audit_service.log_event(
                customization_id=customization_id,
                event_type="DRAFT_UPDATED",
                event_description="Customization draft updated",
                actor_user_id=user_id,
                actor_role=user_role,
                actor_ip_address=user_ip,
            )

            return customization

        except ValidationError as e:
            raise CustomizationError(f"Validation failed: {e.message}")
        except Exception as e:
            await self.db.rollback()
            raise CustomizationError(f"Failed to update customization: {str(e)}")

    async def submit_customization(
        self,
        customization_id: int,
        user_id: int,
        user_role: str,
        user_ip: str,
    ) -> Tuple[Customization, str]:
        """
        Submit customization for approval.
        Returns the customization and the Celery task ID for proof generation.
        """
        try:
            # Get customization
            result = await self.db.execute(
                select(Customization).where(Customization.id == customization_id)
            )
            customization = result.scalar_one_or_none()

            if not customization:
                raise CustomizationError(f"Customization {customization_id} not found")

            # Validate status
            if customization.status != CustomizationStatus.DRAFT:
                raise CustomizationError(
                    f"Cannot submit customization in status {customization.status.value}"
                )

            # Get branding area
            result = await self.db.execute(
                select(BrandingArea).where(
                    BrandingArea.id == customization.branding_area_id
                )
            )
            branding_area = result.scalar_one_or_none()

            # Get order item
            result = await self.db.execute(
                select(OrderItem).where(OrderItem.id == customization.order_item_id)
            )
            order_item = result.scalar_one_or_none()
            if not order_item:
                raise CustomizationError(
                    f"Order item {customization.order_item_id} not found"
                )

            # Calculate price SERVER-SIDE
            calculated_price, price_metadata = self.validator.calculate_price(
                branding_area, order_item.unit_price, customization.content_type
            )

            customization.calculated_price = calculated_price
            customization.price_calculation_metadata = price_metadata

            # Update status
            old_status = customization.status
            customization.status = CustomizationStatus.SUBMITTED
            customization.submitted_at = datetime.utcnow()

            # Create SystemTask to track proof generation
            import uuid
            task_id = str(uuid.uuid4())
            system_task = SystemTask(
                task_id=task_id,
                task_type=TaskType.VISUAL_PROOF,
                status=TaskStatus.PENDING,
                user_id=user_id,
                metadata_json={"customization_id": customization_id}
            )
            self.db.add(system_task)
            await self.db.flush()
            
            # Commit so the task can find the records
            await self.db.commit()

            # Trigger Celery Task
            from app.tasks.render_tasks import generate_visual_proof_task
            generate_visual_proof_task.delay(system_task.id, customization_id)

            # Log submission intent
            await self.audit_service.log_event(
                customization_id=customization_id,
                event_type="SUBMISSION_STARTED",
                event_description=f"Customization submission started. Proof generation offloaded to task {task_id}.",
                actor_user_id=user_id,
                actor_role=user_role,
                actor_ip_address=user_ip,
                old_status=old_status,
                new_status=CustomizationStatus.SUBMITTED,
                metadata={
                    "calculated_price": float(calculated_price),
                    "task_id": task_id,
                },
            )

            return customization, task_id

        except Exception as e:
            await self.db.rollback()
            raise CustomizationError(f"Failed to submit customization: {str(e)}")

    async def freeze_customization(
        self, customization_id: int, reason: str = "Payment captured"
    ) -> Customization:
        """
        Freeze customization permanently.
        """
        try:
            result = await self.db.execute(
                select(Customization).where(Customization.id == customization_id)
            )
            customization = result.scalar_one_or_none()

            if not customization:
                raise CustomizationError(f"Customization {customization_id} not found")

            # Validate status
            if customization.status != CustomizationStatus.APPROVED:
                raise CustomizationError(
                    f"Cannot freeze customization in status {customization.status.value}. Must be APPROVED."
                )

            # Freeze
            old_status = customization.status
            customization.status = CustomizationStatus.FROZEN
            customization.frozen_at = datetime.utcnow()

            await self.db.commit()
            await self.db.refresh(customization)

            # Log freezing
            await self.audit_service.log_event(
                customization_id=customization_id,
                event_type="FROZEN",
                event_description=f"Customization frozen permanently. Reason: {reason}",
                old_status=old_status,
                new_status=CustomizationStatus.FROZEN,
                metadata={"reason": reason},
            )

            return customization

        except Exception as e:
            await self.db.rollback()
            raise CustomizationError(f"Failed to freeze customization: {str(e)}")

    async def get_customization_snapshot(self, customization_id: int) -> dict:
        """
        Get immutable snapshot of customization.
        """
        result = await self.db.execute(
            select(Customization).where(Customization.id == customization_id)
        )
        customization = result.scalar_one_or_none()

        if not customization:
            return {}

        # Get visual proof
        result = await self.db.execute(
            select(VisualProof).where(
                VisualProof.customization_id == customization_id,
                VisualProof.customization_version == customization.version,
            )
        )
        proof = result.scalar_one_or_none()

        snapshot = {
            "customization_id": customization.id,
            "order_id": customization.order_id,
            "order_item_id": customization.order_item_id,
            "version": customization.version,
            "status": customization.status.value,
            "content_type": customization.content_type.value,
            "logo_file_path": customization.logo_file_path,
            "logo_file_hash": customization.logo_file_hash,
            "text_content": customization.text_content,
            "text_font": customization.text_font,
            "text_color": customization.text_color,
            "placement_data": customization.placement_data,
            "calculated_price": float(customization.calculated_price),
            "visual_proof": (
                {
                    "proof_id": proof.id if proof else None,
                    "proof_hash": proof.proof_hash if proof else None,
                    "proof_file_path": proof.proof_file_path if proof else None,
                }
                if proof
                else None
            ),
            "submitted_at": (
                customization.submitted_at.isoformat()
                if customization.submitted_at
                else None
            ),
            "frozen_at": (
                customization.frozen_at.isoformat() if customization.frozen_at else None
            ),
        }

        return snapshot
