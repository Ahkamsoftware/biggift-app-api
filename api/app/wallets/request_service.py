from datetime import datetime
from decimal import Decimal
from typing import List, Optional
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.wallets.models import VoucherPurchaseRequest, Wallet
from app.users.models import User
from app.wallets.funding_service import FundingService
from app.notifications.service import notification_service


class WalletRequestService:
    @staticmethod
    async def create_purchase_request(
        db: AsyncSession,
        vendor_id: int,
        amount: Decimal,
        requested_by_id: int,
        payment_reference: Optional[str] = None,
    ) -> VoucherPurchaseRequest:
        """Create a new point purchase request."""
        request = VoucherPurchaseRequest(
            vendor_id=vendor_id,
            amount=amount,
            requested_by_id=requested_by_id,
            payment_reference=payment_reference,
            status="pending",
        )
        db.add(request)
        await db.flush()
        return request

    @staticmethod
    async def process_request(
        db: AsyncSession,
        request_id: int,
        status: str,
        processed_by_id: int,
        admin_notes: Optional[str] = None,
    ) -> VoucherPurchaseRequest:
        """Approve or reject a point purchase request."""
        result = await db.execute(
            select(VoucherPurchaseRequest).where(VoucherPurchaseRequest.id == request_id)
        )
        request = result.scalar_one_or_none()

        if not request:
            raise ValueError("Request not found")

        if request.status != "pending":
            raise ValueError("Request already processed")

        request.status = status
        request.processed_by_id = processed_by_id
        request.processed_at = datetime.now()
        request.admin_notes = admin_notes

        if status == "approved":
            # If approved, actually credit the vendor wallet
            await FundingService.purchase_vouchers(
                db=db,
                vendor_id=request.vendor_id,
                amount=request.amount,
                payment_reference=request.payment_reference or f"REQ-{request.id}",
                created_by=processed_by_id,
                metadata={"request_id": request.id, "admin_notes": admin_notes},
            )

        await db.commit()

        # Trigger Notification (requested_by_id is a plain user id, no relationship)
        requester_email = (
            await db.execute(select(User.email).where(User.id == request.requested_by_id))
        ).scalar_one_or_none()
        if requester_email:
            if status == "approved":
                await notification_service.notify_purchase_request_approved(
                    db,
                    to_email=requester_email,
                    amount=f"{request.amount} points",
                    user_id=request.requested_by_id,
                )
            elif status == "rejected":
                await notification_service.notify_purchase_request_rejected(
                    db,
                    to_email=requester_email,
                    amount=f"{request.amount} points",
                    reason=admin_notes or "Payment reference could not be verified.",
                    user_id=request.requested_by_id,
                )

        return request

    @staticmethod
    async def get_vendor_requests(
        db: AsyncSession, vendor_id: int
    ) -> List[VoucherPurchaseRequest]:
        """List all requests for a specific vendor."""
        result = await db.execute(
            select(VoucherPurchaseRequest).where(
                VoucherPurchaseRequest.vendor_id == vendor_id
            )
        )
        return list(result.scalars().all())

    @staticmethod
    async def get_all_pending_requests(
        db: AsyncSession,
    ) -> List[VoucherPurchaseRequest]:
        """List all pending requests across all vendors."""
        result = await db.execute(
            select(VoucherPurchaseRequest).where(
                VoucherPurchaseRequest.status == "pending"
            )
        )
        return list(result.scalars().all())


wallet_request_service = WalletRequestService()
