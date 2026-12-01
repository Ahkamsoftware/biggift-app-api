"""
Visual Proof Generation Service

Handles server-side generation of visual proofs for customizations.
Implements tamper detection and immutability guarantees.
Uploads proofs to S3 storage.

ASYNC Implementation.
"""

import logging
from datetime import datetime
from typing import Optional, Tuple
import io
import hashlib
from PIL import Image, ImageDraw, ImageFont
from sqlalchemy.ext.asyncio import AsyncSession
from app.customizations.models import Customization, VisualProof
from app.customizations.enums import ProofStatus
from app.core.storage import storage_service
from app.core.security_service import SecurityService

logger = logging.getLogger(__name__)


class ProofGenerationError(Exception):
    """Raised when proof generation fails."""

    pass


class ProofGenerationService:
    """
    Server-side visual proof generation.
    """

    # Generation engine version
    ENGINE_VERSION = "placeholder_v1.0"

    def __init__(self, db: AsyncSession):
        self.db = db

    async def generate_proof(self, customization: Customization) -> VisualProof:
        """
        Generate visual proof for customization using PIL.
        Loads the specific product template and applies branding at coordinates.
        """
        try:
            # 0. Fetch Branding Area for coordinates and template
            from sqlalchemy import select
            from app.customizations.models import BrandingArea
            from app.products.models import ProductImage

            res = await self.db.execute(
                select(BrandingArea).where(BrandingArea.id == customization.branding_area_id)
            )
            area = res.scalar_one_or_none()
            if not area:
                raise ProofGenerationError("Branding area not found")

            # 1. Load Base Template Image
            if area.reference_image_id:
                res = await self.db.execute(
                    select(ProductImage).where(ProductImage.id == area.reference_image_id)
                )
                ref_img = res.scalar_one_or_none()
                if ref_img:
                    try:
                        template_content = await storage_service.read_file(ref_img.image_url)
                        img = Image.open(io.BytesIO(template_content)).convert("RGB")
                    except Exception as e:
                        logger.warning(f"Failed to load template image, falling back to canvas: {e}")
                        img = Image.new("RGB", (800, 800), color=(245, 245, 245))
                else:
                    img = Image.new("RGB", (800, 800), color=(245, 245, 245))
            else:
                img = Image.new("RGB", (800, 800), color=(245, 245, 245))

            draw = ImageDraw.Draw(img)
            canvas_w, canvas_h = img.size

            # 2. Add Branded Overlay (Branding Area coordinates)
            # Default to center if not defined
            target_x = area.x_coordinate or (canvas_w // 4)
            target_y = area.y_coordinate or (canvas_h // 4)
            target_w = area.width or (canvas_w // 2)
            target_h = area.height or (canvas_h // 2)

            # 3. Overlay Logo if present
            if customization.logo_file_path:
                try:
                    logo_content = await storage_service.read_file(
                        customization.logo_file_path
                    )
                    logo_img = Image.open(io.BytesIO(logo_content))
                    
                    # Resize logo to fit the branding area while maintaining aspect ratio
                    logo_img.thumbnail((target_w, target_h))
                    
                    # Center logo within the branding box
                    actual_w, actual_h = logo_img.size
                    offset_x = target_x + (target_w - actual_w) // 2
                    offset_y = target_y + (target_h - actual_h) // 2
                    
                    img.paste(
                        logo_img,
                        (offset_x, offset_y),
                        logo_img if logo_img.mode == "RGBA" else None,
                    )
                except Exception as logo_err:
                    draw.text(
                        (target_x, target_y),
                        f"[Logo Load Failed: {str(logo_err)}]",
                        fill=(255, 0, 0),
                    )

            # 4. Overlay Text if present
            if customization.text_content:
                text_color = customization.text_color or "#000000"
                # Place text below the branding box or inside if no logo
                text_y = target_y + target_h + 10 if customization.logo_file_path else target_y
                
                draw.text(
                    (target_x, text_y), f"{customization.text_content}", fill=text_color
                )
                
            # Add watermark/header at the top
            draw.text(
                (20, 20),
                f"BIGWISH VISUAL PROOF - {area.area_display_name}",
                fill=(0, 0, 0),
            )

            # 5. Save to BytesIO
            output = io.BytesIO()
            img.save(output, format="PNG")
            img_bytes = output.getvalue()

            s3_key = f"proofs/order_{customization.order_id}/cust_{customization.id}_v{customization.version}.png"

            # 6. Upload to S3
            await storage_service.upload_file(
                file_obj=io.BytesIO(img_bytes),
                destination_path=s3_key,
                content_type="image/png",
            )

            # 7. Create proof record
            proof = VisualProof(
                customization_id=customization.id,
                customization_version=customization.version,
                proof_file_path=s3_key,
                proof_file_name=f"proof_{customization.id}_v{customization.version}.png",
                proof_file_format="PNG",
                proof_file_size_bytes=len(img_bytes),
                proof_hash=hashlib.sha256(img_bytes).hexdigest(),
                generation_engine=f"Pillow_{Image.__version__}",
                generation_parameters={
                    "customization_id": customization.id,
                    "version": customization.version,
                    "canvas_size": [800, 800],
                    "logo_included": bool(customization.logo_file_path),
                    "text_included": bool(customization.text_content),
                },
                status=ProofStatus.GENERATED,
                generated_at=datetime.utcnow(),
            )

            self.db.add(proof)
            await self.db.flush()
            await self.db.commit()
            await self.db.refresh(proof)

            return proof

        except Exception as e:
            await self.db.rollback()
            raise ProofGenerationError(f"Failed to generate image proof: {str(e)}")

    def _generate_placeholder_hash(self, customization: Customization) -> str:
        """
        Generate placeholder hash for proof.
        """
        # Create deterministic hash from customization data
        hash_input = f"{customization.id}_{customization.version}_{customization.content_type.value}"

        if customization.logo_file_hash:
            hash_input += f"_{customization.logo_file_hash}"

        if customization.text_content:
            hash_input += f"_{customization.text_content}"

        return hashlib.sha256(hash_input.encode()).hexdigest()

    async def verify_proof_hash(self, proof: VisualProof) -> bool:
        """
        Verify proof hash matches file stored in S3.
        """
        try:
            # Get file content
            content = await storage_service.read_file(proof.proof_file_path)

            # Calculate hash
            calculated_hash = hashlib.sha256(content).hexdigest()

            # Compare
            is_valid = calculated_hash == proof.proof_hash

            # Update verification status
            if is_valid:
                proof.status = ProofStatus.VERIFIED
                proof.verified_at = datetime.utcnow()
            else:
                security_service = SecurityService(self.db)
                await security_service.trigger_alert(
                    alert_type="TAMPER_DETECTED",
                    severity="CRITICAL",
                    description=f"Manual verification failed for VisualProof {proof.id}.",
                    metadata={"proof_id": proof.id, "expected_hash": proof.proof_hash},
                )

            await self.db.commit()
            return is_valid

        except Exception as e:
            # Validation error (network, missing file, etc)
            print(f"Verification failed: {e}")
            return False

    async def regenerate_proof(
        self, customization: Customization, reason: str
    ) -> VisualProof:
        """
        Regenerate proof.
        """
        # Increment customization version
        customization.version += 1

        # Generate new proof
        new_proof = await self.generate_proof(customization)

        # Log regeneration
        from app.customizations.audit_service import CustomizationAuditService

        audit_service = CustomizationAuditService(self.db)
        await audit_service.log_event(
            customization_id=customization.id,
            event_type="PROOF_REGENERATED",
            event_description=f"Proof regenerated for version {customization.version}. Reason: {reason}",
            metadata={"new_proof_id": new_proof.id, "reason": reason},
        )

        return new_proof

    @staticmethod
    def calculate_file_hash(file_bytes: bytes) -> str:
        """
        Calculate SHA-256 hash of file.
        """
        return hashlib.sha256(file_bytes).hexdigest()
