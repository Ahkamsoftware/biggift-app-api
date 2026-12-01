"""
Customization Audit Service

Handles comprehensive audit logging for all customization events.

ASYNC Implementation.
"""

from datetime import datetime
from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.customizations.models import CustomizationAuditLog
from app.customizations.enums import CustomizationStatus


class CustomizationAuditService:
    """
    Audit trail service for customization system.
    """

    def __init__(self, db: AsyncSession):
        self.db = db

    async def log_event(
        self,
        customization_id: int,
        event_type: str,
        event_description: str,
        actor_user_id: Optional[int] = None,
        actor_role: Optional[str] = None,
        actor_ip_address: Optional[str] = None,
        old_status: Optional[CustomizationStatus] = None,
        new_status: Optional[CustomizationStatus] = None,
        metadata: Optional[dict] = None,
    ) -> CustomizationAuditLog:
        """
        Log a customization event.
        """
        log = CustomizationAuditLog(
            customization_id=customization_id,
            event_type=event_type,
            event_description=event_description,
            actor_user_id=actor_user_id,
            actor_role=actor_role,
            actor_ip_address=actor_ip_address,
            old_status=old_status,
            new_status=new_status,
            extra_data=metadata,
        )

        self.db.add(log)
        await self.db.commit()
        await self.db.refresh(log)

        return log

    async def get_customization_history(
        self, customization_id: int
    ) -> list[CustomizationAuditLog]:
        """
        Get complete audit history for customization.
        """
        result = await self.db.execute(
            select(CustomizationAuditLog)
            .where(CustomizationAuditLog.customization_id == customization_id)
            .order_by(CustomizationAuditLog.created_at.asc())
        )
        return list(result.scalars().all())

    async def generate_dispute_evidence_bundle(self, customization_id: int) -> dict:
        """
        Generate evidence bundle for dispute resolution.
        """
        from app.customizations.models import (
            Customization,
            VisualProof,
            CustomizationApproval,
        )

        # Get customization
        result = await self.db.execute(
            select(Customization).where(Customization.id == customization_id)
        )
        customization = result.scalar_one_or_none()

        if not customization:
            return {"error": "Customization not found"}

        # Get audit trail
        audit_logs = await self.get_customization_history(customization_id)

        # Get visual proofs
        result = await self.db.execute(
            select(VisualProof).where(VisualProof.customization_id == customization_id)
        )
        proofs = result.scalars().all()

        # Get approvals
        result = await self.db.execute(
            select(CustomizationApproval).where(
                CustomizationApproval.customization_id == customization_id
            )
        )
        approvals = result.scalars().all()

        # Build evidence bundle
        bundle = {
            "customization_id": customization_id,
            "order_id": customization.order_id,
            "customization_snapshot": {
                "id": customization.id,
                "version": customization.version,
                "status": customization.status.value,
                "content_type": customization.content_type.value,
                "logo_file_hash": customization.logo_file_hash,
                "text_content": customization.text_content,
                "calculated_price": float(customization.calculated_price),
                "created_at": customization.created_at.isoformat(),
                "submitted_at": (
                    customization.submitted_at.isoformat()
                    if customization.submitted_at
                    else None
                ),
                "frozen_at": (
                    customization.frozen_at.isoformat()
                    if customization.frozen_at
                    else None
                ),
            },
            "visual_proofs": [
                {
                    "id": proof.id,
                    "version": proof.customization_version,
                    "proof_hash": proof.proof_hash,
                    "proof_file_path": proof.proof_file_path,
                    "status": proof.status.value,
                    "generated_at": (
                        proof.generated_at.isoformat() if proof.generated_at else None
                    ),
                }
                for proof in proofs
            ],
            "approvals": [
                {
                    "id": approval.id,
                    "decision": approval.decision.value,
                    "approved_by_user_id": approval.approved_by_user_id,
                    "approver_role": approval.approver_role,
                    "approver_ip": approval.approver_ip_address,
                    "proof_hash_at_approval": approval.proof_hash_at_approval,
                    "created_at": approval.created_at.isoformat(),
                    "rejection_reason": (
                        approval.rejection_reason.value
                        if approval.rejection_reason
                        else None
                    ),
                }
                for approval in approvals
            ],
            "audit_trail": [
                {
                    "id": log.id,
                    "event_type": log.event_type,
                    "event_description": log.event_description,
                    "actor_user_id": log.actor_user_id,
                    "actor_role": log.actor_role,
                    "old_status": log.old_status.value if log.old_status else None,
                    "new_status": log.new_status.value if log.new_status else None,
                    "created_at": log.created_at.isoformat(),
                }
                for log in audit_logs
            ],
        }

        return bundle
