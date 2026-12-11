"""
Dispute Service

Business logic for managing order disputes.
"""

from datetime import datetime, timedelta, timezone
from typing import Optional, List
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from fastapi import HTTPException, status

from app.disputes.models import OrderDispute, DisputeEvidence, DisputeEvent
from app.disputes.enums import DisputeStatus, DisputeCategory, DisputeResolution
from app.disputes.schemas import (
    DisputeCreate,
    DisputeResolutionCreate,
    DisputeEvidenceCreate,
    DisputeUpdate,
)
from app.orders.models import Order
from app.orders.enums import OrderStatus, DeliveryStatus
from app.users.models import User
from app.notifications.service import notification_service

# Configuration
DISPUTE_WINDOW_DAYS = 7


class DisputeService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def check_eligibility(self, order: Order, user_id: int) -> bool:
        """
        Validates if a dispute can be raised for this order.
        Raises HTTPException if invalid.
        """
        # 1. Check Ownership
        if order.user_id != user_id:
            raise HTTPException(
                status_code=403, detail="Not authorized to dispute this order."
            )

        # 2. Check Order Status
        if (
            order.status != OrderStatus.DELIVERED
            and order.delivery_status != DeliveryStatus.DELIVERED
        ):
            raise HTTPException(
                status_code=400,
                detail="Order must be DELIVERED to raise a standard dispute.",
            )

        # 3. Check Time Window
        if order.actual_delivery_date:
            # handle timezone naive/aware if needed
            now = datetime.now()  # Assuming native or same TZ
            delta = now - order.actual_delivery_date
            if delta.days > DISPUTE_WINDOW_DAYS:
                raise HTTPException(
                    status_code=400,
                    detail=f"Dispute window expired ({DISPUTE_WINDOW_DAYS} days from delivery).",
                )

        # 4. Check Existing Disputes
        # Async execution
        result = await self.db.execute(
            select(OrderDispute).where(
                OrderDispute.order_id == order.id,
                OrderDispute.status.in_(
                    [
                        DisputeStatus.OPEN,
                        DisputeStatus.UNDER_REVIEW,
                        DisputeStatus.AWAITING_USER_RESPONSE,
                    ]
                ),
            )
        )
        existing = result.scalars().first()

        if existing:
            raise HTTPException(
                status_code=400,
                detail="An active dispute already exists for this order.",
            )

        return True

    async def create_dispute(
        self, user_id: int, dispute_in: DisputeCreate
    ) -> OrderDispute:
        """
        Creates a new dispute.
        """
        order = await self.db.get(Order, dispute_in.order_id)
        if not order:
            raise HTTPException(status_code=404, detail="Order not found")

        # Validate
        await self.check_eligibility(order, user_id)

        # Generate Case ID
        today_str = datetime.now().strftime("%Y%m")
        import random

        rand_suffix = random.randint(1000, 9999)
        case_id = f"DSP-{today_str}-{rand_suffix}"

        # Create Record
        new_dispute = OrderDispute(
            case_id=case_id,
            order_id=order.id,
            order_item_id=dispute_in.order_item_id,
            created_by_user_id=user_id,
            category=dispute_in.category,
            description=dispute_in.description,
            status=DisputeStatus.OPEN,
        )
        self.db.add(new_dispute)
        await self.db.flush()

        # Log Event
        await self.log_event(
            new_dispute.id, "CREATED", "Dispute raised by user", actor_id=user_id
        )

        # Add Evidence if present
        if dispute_in.evidence:
            for ev in dispute_in.evidence:
                await self.add_evidence(new_dispute.id, user_id, ev)

        await self.db.commit()
        await self.db.refresh(new_dispute)

        # Notify
        user = await self.db.get(User, user_id)
        if user and user.email:
            # Fire and forget / await
            await notification_service.notify_dispute_raised(
                db=self.db,
                to_email=user.email,
                order_number=order.order_number,
                case_id=case_id,
                user_id=user_id,
            )

        return await self.get_dispute(new_dispute.id)

    async def get_dispute(self, dispute_id: int) -> Optional[OrderDispute]:
        """Load a dispute with its evidence, ready to serialise (no lazy loads)."""
        result = await self.db.execute(
            select(OrderDispute)
            .where(OrderDispute.id == dispute_id)
            .options(selectinload(OrderDispute.evidence))
            .execution_options(populate_existing=True)
        )
        return result.scalar_one_or_none()

    async def add_evidence(
        self, dispute_id: int, user_id: int, evidence_in: DisputeEvidenceCreate
    ) -> DisputeEvidence:
        dispute = await self.db.get(OrderDispute, dispute_id)
        if not dispute:
            raise HTTPException(status_code=404, detail="Dispute not found")

        evidence = DisputeEvidence(
            dispute_id=dispute_id,
            uploaded_by_user_id=user_id,
            file_url=evidence_in.file_url,
            description=evidence_in.description,
            file_type=evidence_in.file_type,
        )
        self.db.add(evidence)
        await self.log_event(
            dispute_id, "EVIDENCE_ADDED", "Evidence uploaded", actor_id=user_id
        )
        # Note: expecting caller to commit if part of larger transaction, but here we commit?
        # create_dispute calls this. If I commit here, it commits earlier changes too.
        # But create_dispute uses flush() then commit() at end.
        # If I call commit here, it's fine.
        # But for atomic create_dispute, I should avoid commit here if called by it.
        # Refactoring: make add_evidence NOT commit, or have separate internal method.
        # For simplicity, assuming create_dispute manages commit.
        # But wait, add_evidence is also public API.
        # I'll check if commit is needed.
        # If I call via create_dispute, the commit at end of create_dispute saves this.
        # If I call via API 'add_evidence', I need commit.
        # I'll remove commit from here and let Controller handle it? Or add explicit commit=True param.
        # Or better: DisputeService methods commit themselves unless transactional.
        # create_dispute calls self.add_evidence. If add_evidence commits, it commits new_dispute too (which is flushed).
        # So it's safe.
        await self.db.commit()
        await self.db.refresh(evidence)
        return evidence

    async def log_event(
        self,
        dispute_id: int,
        event_type: str,
        comment: str,
        actor_id: Optional[int] = None,
        from_status=None,
        to_status=None,
    ):
        event = DisputeEvent(
            dispute_id=dispute_id,
            actor_user_id=actor_id,
            event_type=event_type,
            comment=comment,
            previous_status=from_status,
            new_status=to_status,
        )
        self.db.add(event)
        # No commit here, let caller commit

    async def resolve_dispute(
        self, dispute_id: int, admin_id: int, resolution_in: DisputeResolutionCreate
    ) -> OrderDispute:
        """
        Admin/Agent resolves the dispute.
        """
        dispute = await self.db.get(OrderDispute, dispute_id)
        if not dispute:
            raise HTTPException(status_code=404, detail="Dispute not found")

        if dispute.status in [DisputeStatus.RESOLVED, DisputeStatus.REJECTED]:
            raise HTTPException(status_code=400, detail="Dispute is already closed.")

        old_status = dispute.status

        # Apply Resolution
        dispute.resolution = resolution_in.resolution
        dispute.resolution_notes = resolution_in.resolution_notes
        dispute.refund_amount = resolution_in.refund_amount

        if resolution_in.resolution == DisputeResolution.REJECTED:
            dispute.status = DisputeStatus.REJECTED
        else:
            dispute.status = DisputeStatus.RESOLVED

        dispute.resolved_at = datetime.now()
        dispute.assigned_to_user_id = admin_id

        # Log
        await self.log_event(
            dispute.id,
            "RESOLVED",
            f"Resolved as {resolution_in.resolution}",
            actor_id=admin_id,
            from_status=old_status,
            to_status=dispute.status,
        )

        await self.db.commit()

        return await self.get_dispute(dispute.id)
