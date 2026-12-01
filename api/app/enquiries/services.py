import logging
from typing import List, Optional, Tuple
from sqlalchemy import select, func, desc
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.enquiries.models import Enquiry, EnquiryReply
from app.enquiries.schemas import EnquiryCreate, EnquiryUpdate, ReplyCreate
from app.enquiries.enums import EnquiryStatus
from app.core.email import EmailService, EmailRequest
from app.audit.service import audit_service
from app.audit.enums import AuditAction, AuditEntity

logger = logging.getLogger(__name__)


class EnquiryService:
    def __init__(self, email_service: EmailService):
        self.email_service = email_service

    async def create_enquiry(
        self, db: AsyncSession, vendor_id: Optional[int], schema: EnquiryCreate
    ) -> Enquiry:
        """
        Public submission of an enquiry.
        """
        enquiry = Enquiry(vendor_id=vendor_id, **schema.dict())
        db.add(enquiry)
        await db.commit()
        await db.refresh(enquiry)

        # 2. Notify Admins/Vendors (Phase 3: Real-time Support)
        try:
            from app.notifications.service import notification_service
            from app.profiles.models import VendorProfile
            from app.users.models import User

            # Simple content for in-app notification
            title = f"New Enquiry: {enquiry.subject}"
            content = f"Client {enquiry.full_name} ({enquiry.company_name or 'N/A'}) submitted a new enquiry."

            target_user_ids = []
            if vendor_id:
                # Find a vendor admin to notify
                stmt = (
                    select(VendorProfile.user_id)
                    .where(VendorProfile.vendor_id == vendor_id)
                    .limit(1)
                )
                result = await db.execute(stmt)
                uid = result.scalar_one_or_none()
                if uid:
                    target_user_ids.append(uid)
            else:
                # Platform-level enquiry: Notify Super Admins
                stmt = select(User.id).where(User.is_superuser == True).limit(5)
                result = await db.execute(stmt)
                target_user_ids = list(result.scalars().all())

            for target_user_id in target_user_ids:
                await notification_service.notify_in_app(
                    db=db,
                    user_id=target_user_id,
                    subject=title,
                    content=content,
                )
        except Exception as e:
            logger.warning(
                f"Failed to send in-app notification for enquiry {enquiry.id}: {str(e)}"
            )

        return enquiry

    async def get_enquiries(
        self,
        db: AsyncSession,
        vendor_id: Optional[int] = None,
        status: Optional[EnquiryStatus] = None,
        assigned_to: Optional[int] = None,
        offset: int = 0,
        limit: int = 20,
        allow_all: bool = False,
    ) -> Tuple[List[Enquiry], int]:
        """
        List enquiries with pagination and filtering.
        If allow_all is True, vendor_id filter is skipped (for superadmins).
        """
        query = select(Enquiry)
        
        if not allow_all:
            query = query.where(Enquiry.vendor_id == vendor_id)

        if status:
            query = query.where(Enquiry.status == status)
        if assigned_to:
            query = query.where(Enquiry.assigned_to == assigned_to)

        # Count query
        count_query = select(func.count()).select_from(query.subquery())
        total_count = (await db.execute(count_query)).scalar_one()

        # Data query
        query = query.order_by(desc(Enquiry.created_at)).offset(offset).limit(limit)
        result = await db.execute(query)

        return list(result.scalars().all()), total_count

    async def get_enquiry(
        self, db: AsyncSession, enquiry_id: int, vendor_id: Optional[int], is_superuser: bool = False
    ) -> Optional[Enquiry]:
        """
        Get detailed enquiry with replies.
        Superusers can access any enquiry regardless of vendor_id.
        """
        query = (
            select(Enquiry)
            .where(Enquiry.id == enquiry_id)
            .options(selectinload(Enquiry.replies))
        )
        
        if not is_superuser:
            query = query.where(Enquiry.vendor_id == vendor_id)
            
        result = await db.execute(query)
        return result.scalar_one_or_none()

    async def update_enquiry(
        self,
        db: AsyncSession,
        enquiry_id: int,
        vendor_id: Optional[int],
        schema: EnquiryUpdate,
        admin_id: int,
        is_superuser: bool = False,
    ) -> Optional[Enquiry]:
        """
        Update enquiry metadata (status, priority, assignment).
        """
        enquiry = await self.get_enquiry(db, enquiry_id, vendor_id, is_superuser=is_superuser)
        if not enquiry:
            return None

        changes = {}
        for field, value in schema.dict(exclude_unset=True).items():
            old_value = getattr(enquiry, field)
            if old_value != value:
                setattr(enquiry, field, value)
                changes[field] = {"old": str(old_value), "new": str(value)}

        if changes:
            await audit_service.log_action(
                db=db,
                user_id=admin_id,
                action=AuditAction.UPDATE,
                entity_type=AuditEntity.ENQUIRY,
                entity_id=str(enquiry_id),
                changes=changes,
            )
            await db.commit()
            await db.refresh(enquiry)

        return enquiry

    async def create_reply(
        self,
        db: AsyncSession,
        enquiry_id: int,
        vendor_id: Optional[int],
        schema: ReplyCreate,
        admin_id: int,
        is_superuser: bool = False,
    ) -> Optional[EnquiryReply]:
        """
        Create a reply, send email, and update enquiry status.
        """
        enquiry = await self.get_enquiry(db, enquiry_id, vendor_id, is_superuser=is_superuser)
        if not enquiry:
            return None

        # 1. Create Reply Record
        reply_subject = f"RE: {enquiry.subject}"
        reply = EnquiryReply(
            enquiry_id=enquiry_id,
            admin_id=admin_id,
            subject=reply_subject,
            message=schema.message,
        )
        db.add(reply)

        # 2. Update Enquiry Status (Auto-transition to IN_PROGRESS)
        if enquiry.status == EnquiryStatus.NEW:
            enquiry.status = EnquiryStatus.IN_PROGRESS
            await audit_service.log_action(
                db=db,
                user_id=admin_id,
                action=AuditAction.UPDATE,
                entity_type=AuditEntity.ENQUIRY,
                entity_id=str(enquiry_id),
                changes={"status": {"old": "NEW", "new": "IN_PROGRESS"}},
            )

        # 3. Send Email
        # In a real SaaS, from_name might be the Vendor Name
        email_request = EmailRequest(
            to=enquiry.email,
            subject=reply_subject or "Enquiry Reply",
            html_body=schema.message.replace("\n", "<br>"),
            tags={"type": "enquiry_reply"},
        )
        await self.email_service.send_email(email_request)

        # 4. Log Action
        await audit_service.log_action(
            db=db,
            user_id=admin_id,
            action=AuditAction.CREATE,
            entity_type=AuditEntity.ENQUIRY,
            entity_id=f"{enquiry_id}/reply",
            changes={"message": schema.message},
        )

        await db.commit()
        await db.refresh(reply)
        return reply


# Dependency provider
async def get_enquiry_service():
    from app.core.email import email_service

    return EnquiryService(email_service)
