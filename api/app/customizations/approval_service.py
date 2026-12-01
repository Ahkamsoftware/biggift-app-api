"""
Customization Approval Service

Handles the approval workflow for customizations.
Enforces strict role-based access control and audit logging.

ASYNC Implementation.
"""

from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, desc
from app.customizations.models import (
    Customization,
    CustomizationApproval,
    VisualProof,
)
from app.customizations.enums import (
    CustomizationStatus,
    ApprovalDecision,
    RejectionReason,
)
from app.customizations.audit_service import CustomizationAuditService
from app.notifications.service import notification_service
from app.users.models import User
from app.orders.models import Order, OrderItem


class ApprovalError(Exception):
    """Raised when approval/rejection fails."""

    pass


class ApprovalService:
    """
    Manages customization approval workflow.
    """

    def __init__(self, db: AsyncSession):
        self.db = db
        self.audit_service = CustomizationAuditService(db)

    async def approve_customization(
        self,
        customization_id: int,
        visual_proof_id: int,
        approver_user_id: int,
        approver_role: str,
        approver_ip: str,
        approver_user_agent: str,
        approval_notes: Optional[str] = None,
    ) -> CustomizationApproval:
        """
        Approve a customization.

        CRITICAL: This creates a binding legal record.
        """
        # 1. Permission Check (Strict)
        allowed_roles = ["ADMIN", "VENDOR_ADMIN"]
        if approver_role not in allowed_roles:
            raise ApprovalError(f"Role {approver_role} not authorized to approve")

        # 2. Get Customization and Proof
        customization_result = await self.db.execute(
            select(Customization).where(Customization.id == customization_id)
        )
        customization = customization_result.scalar_one_or_none()

        proof_result = await self.db.execute(
            select(VisualProof).where(VisualProof.id == visual_proof_id)
        )
        visual_proof = proof_result.scalar_one_or_none()

        if not customization:
            raise ApprovalError("Customization not found")
        if not visual_proof:
            raise ApprovalError("Visual proof not found")

        # 3. Validate State
        if customization.status != CustomizationStatus.PENDING_APPROVAL:
            raise ApprovalError(
                f"Customization in status {customization.status} cannot be approved"
            )

        # Verify proof belongs to this customization and version
        if (
            visual_proof.customization_id != customization.id
            or visual_proof.customization_version != customization.version
        ):
            raise ApprovalError(
                "Visual proof does not match current customization version"
            )

        # 4. Create Approval Record
        approval = CustomizationApproval(
            customization_id=customization.id,
            customization_version=customization.version,
            decision=ApprovalDecision.APPROVED,
            visual_proof_id=visual_proof.id,
            proof_hash_at_approval=visual_proof.proof_hash,
            approved_by_user_id=approver_user_id,
            approver_role=approver_role,
            approver_ip_address=approver_ip,
            approver_user_agent=approver_user_agent,
            approval_notes=approval_notes,
        )
        self.db.add(approval)

        # 5. Update Status
        old_status = customization.status
        customization.status = CustomizationStatus.APPROVED

        # 6. Audit Log
        await self.audit_service.log_event(
            customization_id=customization.id,
            event_type="CUSTOMIZATION_APPROVED",
            event_description=f"Customization approved by {approver_role}",
            actor_user_id=approver_user_id,
            actor_role=approver_role,
            actor_ip_address=approver_ip,
            old_status=old_status,
            new_status=CustomizationStatus.APPROVED,
            metadata={
                "proof_id": visual_proof.id,
                "proof_hash": visual_proof.proof_hash,
            },
        )

        await self.db.commit()
        await self.db.refresh(approval)

        # 7. Send Notification (Async)
        try:
            # Fetch User Email and Context
            user_result = await self.db.execute(
                select(User).where(User.id == customization.created_by_user_id)
            )
            user = user_result.scalar_one_or_none()

            order_result = await self.db.execute(
                select(Order).where(Order.id == customization.order_id)
            )
            order = order_result.scalar_one_or_none()

            item_result = await self.db.execute(
                select(OrderItem).where(OrderItem.id == customization.order_item_id)
            )
            item = item_result.scalar_one_or_none()

            if user and user.email and order:
                product_name = item.product_name if item else "Product"
                await notification_service.notify_customization_approved(
                    db=self.db,
                    to_email=user.email,
                    order_number=order.order_number,
                    product_name=product_name,
                    user_id=user.id,
                )
        except Exception as e:
            # Log but don't fail the transaction
            print(f"Failed to send notification: {e}")

        return approval

    async def reject_customization(
        self,
        customization_id: int,
        rejection_reason: RejectionReason,
        rejector_user_id: int,
        rejector_role: str,
        rejector_ip: str,
        rejector_user_agent: str,
        rejection_notes: str,
    ) -> CustomizationApproval:
        """
        Reject a customization.
        """
        # 1. Permission Check
        allowed_roles = ["ADMIN", "VENDOR_ADMIN"]
        if rejector_role not in allowed_roles:
            raise ApprovalError(f"Role {rejector_role} not authorized to reject")

        # 2. Get Customization
        result = await self.db.execute(
            select(Customization).where(Customization.id == customization_id)
        )
        customization = result.scalar_one_or_none()

        if not customization:
            raise ApprovalError("Customization not found")

        if customization.status != CustomizationStatus.PENDING_APPROVAL:
            raise ApprovalError(
                f"Customization in status {customization.status} cannot be rejected"
            )

        # 3. Create Rejection Record
        approval = CustomizationApproval(
            customization_id=customization.id,
            customization_version=customization.version,
            decision=ApprovalDecision.REJECTED,
            rejection_reason=rejection_reason,
            approved_by_user_id=rejector_user_id,  # "Actioned by"
            approver_role=rejector_role,
            approver_ip_address=rejector_ip,
            approver_user_agent=rejector_user_agent,
            approval_notes=rejection_notes,
        )
        self.db.add(approval)

        # 4. Update Status
        old_status = customization.status
        customization.status = CustomizationStatus.REJECTED

        # 5. Audit Log
        await self.audit_service.log_event(
            customization_id=customization.id,
            event_type="CUSTOMIZATION_REJECTED",
            event_description=f"Customization rejected: {rejection_reason.value}",
            actor_user_id=rejector_user_id,
            actor_role=rejector_role,
            actor_ip_address=rejector_ip,
            old_status=old_status,
            new_status=CustomizationStatus.REJECTED,
            metadata={"reason": rejection_reason.value, "notes": rejection_notes},
        )

        await self.db.commit()
        await self.db.refresh(approval)

        # 6. Send Notification (Async)
        try:
            # Fetch User Email and Context
            user_result = await self.db.execute(
                select(User).where(User.id == customization.created_by_user_id)
            )
            user = user_result.scalar_one_or_none()

            order_result = await self.db.execute(
                select(Order).where(Order.id == customization.order_id)
            )
            order = order_result.scalar_one_or_none()

            item_result = await self.db.execute(
                select(OrderItem).where(OrderItem.id == customization.order_item_id)
            )
            item = item_result.scalar_one_or_none()

            if user and user.email and order:
                product_name = item.product_name if item else "Product"
                await notification_service.notify_customization_rejected(
                    db=self.db,
                    to_email=user.email,
                    order_number=order.order_number,
                    product_name=product_name,
                    reason=f"{rejection_reason.value} - {rejection_notes}",
                    user_id=user.id,
                )
        except Exception as e:
            print(f"Failed to send notification: {e}")

        return approval

    async def get_pending_approvals(
        self, approver_role: str, limit: int = 20, offset: int = 0
    ) -> list[Customization]:
        """
        Get list of customizations pending approval.
        TODO: Add vendor-specific filtering if needed.
        """
        query = (
            select(Customization)
            .where(Customization.status == CustomizationStatus.PENDING_APPROVAL)
            .order_by(Customization.submitted_at.asc())
            .limit(limit)
            .offset(offset)
        )

        result = await self.db.execute(query)
        return list(result.scalars().all())

    async def get_approval_history(
        self, customization_id: int
    ) -> list[CustomizationApproval]:
        """
        Get approval/rejection history for a customization.
        """
        query = (
            select(CustomizationApproval)
            .where(CustomizationApproval.customization_id == customization_id)
            .order_by(CustomizationApproval.created_at.desc())
        )

        result = await self.db.execute(query)
        return list(result.scalars().all())
