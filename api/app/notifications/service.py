from typing import Optional, Any, Dict
from sqlalchemy.ext.asyncio import AsyncSession
from app.notifications.models import NotificationLog
from app.notifications.enums import (
    NotificationType,
    NotificationStatus,
    NotificationChannel,
)
from app.core.celery_app import celery_app
from . import templates


class NotificationService:
    async def send_notification(
        self,
        db: AsyncSession,
        to: str,
        subject: str,
        content: str,
        user_id: Optional[int] = None,
        type: NotificationType = NotificationType.EMAIL,
        channel: NotificationChannel = NotificationChannel.EMAIL,
    ):
        """
        Record and queue a notification.
        """
        log = NotificationLog(
            user_id=user_id,
            type=type,
            channel=channel,
            recipient=to,
            subject=subject,
            content=content,
            status=(
                NotificationStatus.SENT
                if channel == NotificationChannel.IN_APP
                else NotificationStatus.QUEUED
            ),
        )
        db.add(log)
        await db.commit()
        await db.refresh(log)

        if channel != NotificationChannel.IN_APP:
            try:
                # Trigger Celery Task (using name string to avoid circular deps)
                task_result = celery_app.send_task(
                    "app.tasks.notification_tasks.process_notification_task",
                    args=[log.id],
                )
                log.provider_message_id = str(task_result.id)
                await db.commit()
            except Exception as e:
                log.status = NotificationStatus.FAILED
                log.error_message = f"Broker enqueue failed: {str(e)}"
                await db.commit()

        return log

    async def notify_in_app(
        self,
        db: AsyncSession,
        user_id: int,
        subject: str,
        content: str,
    ):
        """Persistent in-app notification with real-time WebSocket push."""
        log = await self.send_notification(
            db,
            to=f"user_{user_id}",
            subject=subject,
            content=content,
            user_id=user_id,
            type=NotificationType.IN_APP,
            channel=NotificationChannel.IN_APP,
        )

        # Push to active WebSocket clients if available
        try:
            from app.notifications.websockets import manager

            await manager.send_personal_message(
                {
                    "id": log.id,
                    "subject": subject,
                    "content": content,
                    "created_at": log.created_at.isoformat(),
                    "is_read": False,
                },
                user_id,
            )
        except ImportError:
            pass  # Fail gracefully if websockets aren't fully initialized

        return log

    async def send_email(
        self,
        db: AsyncSession,
        to: str,
        subject: str,
        content: str,
        user_id: Optional[int] = None,
    ):
        """Legacy alias for backward compatibility or direct email calls."""
        return await self.send_notification(db, to, subject, content, user_id=user_id)

    async def notify_order_cancelled(
        self,
        db: AsyncSession,
        to_email: str,
        order_number: str,
        reason: str,
        user_id: Optional[int] = None,
    ):
        """Notify user about order cancellation."""
        subject, content = templates.get_order_cancelled_template(order_number, reason)
        await self.send_notification(db, to_email, subject, content, user_id=user_id)
        if user_id:
            await self.notify_in_app(db, user_id, subject, content)

    async def notify_order_refund_processed(
        self,
        db: AsyncSession,
        to_email: str,
        order_number: str,
        amount: str,
        user_id: Optional[int] = None,
    ):
        """Notify user about refund."""
        subject, content = templates.get_order_refund_template(order_number, amount)
        await self.send_notification(db, to_email, subject, content, user_id=user_id)
        if user_id:
            await self.notify_in_app(db, user_id, subject, content)

    async def notify_return_requested(
        self,
        db: AsyncSession,
        to_email: str,
        order_number: str,
        user_id: Optional[int] = None,
    ):
        """Notify admin/vendor about return request."""
        subject, content = templates.get_return_requested_template(order_number)
        return await self.send_notification(
            db, to_email, subject, content, user_id=user_id
        )

    async def notify_order_confirmed(
        self,
        db: AsyncSession,
        to_email: str,
        order_number: str,
        user_id: Optional[int] = None,
    ):
        """Notify user about order confirmation."""
        subject, content = templates.get_order_confirmed_template(order_number)
        await self.send_notification(db, to_email, subject, content, user_id=user_id)
        if user_id:
            await self.notify_in_app(db, user_id, subject, content)

    async def notify_order_shipped(
        self,
        db: AsyncSession,
        to_email: str,
        order_number: str,
        tracking_number: str = "N/A",
        user_id: Optional[int] = None,
    ):
        """Notify user about shipment."""
        subject, content = templates.get_order_shipped_template(
            order_number, tracking_number
        )
        await self.send_notification(db, to_email, subject, content, user_id=user_id)
        if user_id:
            await self.notify_in_app(db, user_id, subject, content)

    async def notify_order_delivered(
        self,
        db: AsyncSession,
        to_email: str,
        order_number: str,
        user_id: Optional[int] = None,
    ):
        """Notify user about delivery."""
        subject, content = templates.get_order_delivered_template(order_number)
        await self.send_notification(db, to_email, subject, content, user_id=user_id)
        if user_id:
            await self.notify_in_app(db, user_id, subject, content)

    async def notify_return_approved(
        self,
        db: AsyncSession,
        to_email: str,
        order_number: str,
        user_id: Optional[int] = None,
    ):
        """Notify user about return approval."""
        subject, content = templates.get_return_approved_template(order_number)
        await self.send_notification(db, to_email, subject, content, user_id=user_id)
        if user_id:
            await self.notify_in_app(db, user_id, subject, content)

    async def notify_return_rejected(
        self,
        db: AsyncSession,
        to_email: str,
        order_number: str,
        reason: str,
        user_id: Optional[int] = None,
    ):
        """Notify user about return rejection."""
        subject, content = templates.get_return_rejected_template(order_number, reason)
        await self.send_notification(db, to_email, subject, content, user_id=user_id)
        if user_id:
            await self.notify_in_app(db, user_id, subject, content)

    async def notify_customization_approved(
        self,
        db: AsyncSession,
        to_email: str,
        order_number: str,
        product_name: str,
        user_id: Optional[int] = None,
    ):
        """Notify user about customization approval."""
        subject, content = templates.get_approval_template(order_number, product_name)
        await self.send_notification(db, to_email, subject, content, user_id=user_id)
        if user_id:
            await self.notify_in_app(db, user_id, subject, content)

    async def notify_customization_rejected(
        self,
        db: AsyncSession,
        to_email: str,
        order_number: str,
        product_name: str,
        reason: str,
        user_id: Optional[int] = None,
    ):
        """Notify user about customization rejection."""
        subject, content = templates.get_rejection_template(
            order_number, product_name, reason
        )
        await self.send_notification(db, to_email, subject, content, user_id=user_id)
        if user_id:
            await self.notify_in_app(db, user_id, subject, content)

    async def notify_customization_submitted(
        self,
        db: AsyncSession,
        to_email: str,
        order_number: str,
        product_name: str,
        customization_id: int,
        secure_link: str = "#",
        user_id: Optional[int] = None,
    ):
        """Notify admin about new customization submission."""
        subject, content = templates.get_submission_template(
            order_number, product_name, secure_link
        )
        return await self.send_notification(
            db, to_email, subject, content, user_id=user_id
        )

    async def notify_product_request_approved(
        self,
        db: AsyncSession,
        to_email: str,
        product_name: str,
        admin_comments: str,
        user_id: Optional[int] = None,
    ):
        """Notify vendor about product request approval."""
        subject, content = templates.get_product_request_approved_template(
            product_name, admin_comments
        )
        await self.send_notification(db, to_email, subject, content, user_id=user_id)
        if user_id:
            await self.notify_in_app(db, user_id, subject, content)

    async def notify_product_request_rejected(
        self,
        db: AsyncSession,
        to_email: str,
        product_name: str,
        reason: str,
        user_id: Optional[int] = None,
    ):
        """Notify vendor about product request rejection."""
        subject, content = templates.get_product_request_rejected_template(
            product_name, reason
        )
        await self.send_notification(db, to_email, subject, content, user_id=user_id)
        if user_id:
            await self.notify_in_app(db, user_id, subject, content)

    async def notify_purchase_request_approved(
        self,
        db: AsyncSession,
        to_email: str,
        amount: str,
        user_id: Optional[int] = None,
    ):
        """Notify vendor about point purchase approval."""
        subject, content = templates.get_purchase_request_approved_template(amount)
        await self.send_notification(db, to_email, subject, content, user_id=user_id)
        if user_id:
            await self.notify_in_app(db, user_id, subject, content)

    async def notify_purchase_request_rejected(
        self,
        db: AsyncSession,
        to_email: str,
        amount: str,
        reason: str,
        user_id: Optional[int] = None,
    ):
        """Notify vendor about point purchase rejection."""
        subject, content = templates.get_purchase_request_rejected_template(
            amount, reason
        )
        await self.send_notification(db, to_email, subject, content, user_id=user_id)
        if user_id:
            await self.notify_in_app(db, user_id, subject, content)

    async def notify_dispute_raised(
        self,
        db: AsyncSession,
        to_email: str,
        order_number: str,
        case_id: str,
        user_id: Optional[int] = None,
    ):
        """Notify user about dispute receipt."""
        subject, content = templates.get_dispute_raised_template(order_number, case_id)
        await self.send_notification(db, to_email, subject, content, user_id=user_id)
        if user_id:
            await self.notify_in_app(db, user_id, subject, content)

    async def notify_dispute_resolved(
        self,
        db: AsyncSession,
        to_email: str,
        order_number: str,
        case_id: str,
        resolution: str,
        user_id: Optional[int] = None,
    ):
        """Notify user about dispute resolution."""
        subject, content = templates.get_dispute_resolved_template(
            order_number, case_id, resolution
        )
        await self.send_notification(db, to_email, subject, content, user_id=user_id)
        if user_id:
            await self.notify_in_app(db, user_id, subject, content)

    async def notify_dispute_rejected(
        self,
        db: AsyncSession,
        to_email: str,
        order_number: str,
        case_id: str,
        reason: str,
        user_id: Optional[int] = None,
    ):
        """Notify user about dispute rejection."""
        subject, content = templates.get_dispute_rejected_template(
            order_number, case_id, reason
        )
        await self.send_notification(db, to_email, subject, content, user_id=user_id)
        if user_id:
            await self.notify_in_app(db, user_id, subject, content)

    async def bulk_send_notification(
        self,
        db: AsyncSession,
        to_email: str,
        subject: str,
        summary_lines: list[str],
        user_id: Optional[int] = None,
    ):
        """
        Send a generic consolidated/summarized notification to avoid spamming the user.
        """
        content = "Here is a summary of recent events:\n\n"
        content += "\n".join(f"- {line}" for line in summary_lines)

        await self.send_notification(db, to_email, subject, content, user_id=user_id)
        if user_id:
            await self.notify_in_app(db, user_id, subject, content)

    async def notify_bulk_upload_completed(
        self,
        db: AsyncSession,
        to_email: str,
        filename: str,
        total_rows: int,
        success_count: int,
        failed_count: int,
        user_id: Optional[int] = None,
    ):
        """Notify admin about bulk upload results."""
        subject, content = templates.get_bulk_upload_summary_template(
            filename, total_rows, success_count, failed_count
        )
        await self.send_notification(db, to_email, subject, content, user_id=user_id)
        if user_id:
            await self.notify_in_app(db, user_id, subject, content)


notification_service = NotificationService()
