"""
Email Logging Service

Service for logging email delivery attempts, tracking failures,
and providing observability into email operations.
"""

import logging
from typing import Optional, Dict, Any
from datetime import datetime

from sqlalchemy import select, func
from sqlalchemy.types import Integer
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.email.models import EmailLog
from app.core.email.schemas import EmailResponse, EmailDeliveryStatus

logger = logging.getLogger(__name__)


class EmailLoggingService:
    """Service for email delivery logging and observability"""
    
    @staticmethod
    async def log_email_delivery(
        db: AsyncSession,
        email_response: EmailResponse,
        email_type: str,
        recipient_user_id: Optional[int] = None,
        batch_id: Optional[str] = None,
        is_test_mode: bool = False,
        original_recipient: Optional[str] = None,
        test_recipient: Optional[str] = None,
        subject: Optional[str] = None,
        metadata: Optional[Dict[str, Any]] = None,
    ) -> EmailLog:
        """
        Log an email delivery attempt.
        
        Args:
            db: Database session
            email_response: Email delivery response
            email_type: Type of email (employee_invite, password_reset, etc.)
            recipient_user_id: User ID if recipient is a user
            batch_id: Batch ID for bulk sends
            is_test_mode: Whether email was sent in test mode
            original_recipient: Original recipient if test mode
            test_recipient: Test recipient if test mode
            subject: Email subject
            metadata: Additional metadata
        
        Returns:
            EmailLog: Created log record
        """
        log_entry = EmailLog(
            email_id=email_response.email_id,
            batch_id=batch_id,
            recipient_email=email_response.recipient,
            recipient_user_id=recipient_user_id,
            subject=subject or "No subject",
            email_type=email_type,
            status=email_response.status.value,
            is_test_mode=is_test_mode,
            original_recipient_email=original_recipient,
            test_recipient_email=test_recipient,
            provider_response=email_response.provider_response,
            error_message=email_response.error_message,
            retry_count=0,
            email_metadata=metadata,
            sent_at=email_response.sent_at,
        )
        
        db.add(log_entry)
        await db.commit()
        await db.refresh(log_entry)
        
        logger.info(
            f"Email delivery logged: email_id={email_response.email_id}, "
            f"status={email_response.status}, type={email_type}, test_mode={is_test_mode}"
        )
        
        return log_entry
    
    @staticmethod
    async def get_delivery_stats(
        db: AsyncSession,
        email_type: Optional[str] = None,
        start_date: Optional[datetime] = None,
        end_date: Optional[datetime] = None,
    ) -> Dict[str, Any]:
        """
        Get aggregated email delivery statistics.
        
        Args:
            db: Database session
            email_type: Optional filter by email type
            start_date: Optional start date filter
            end_date: Optional end date filter
        
        Returns:
            Dict: Aggregated statistics
        """
        query = select(
            func.count(EmailLog.id).label("total"),
            func.sum(func.cast(EmailLog.status == EmailDeliveryStatus.SENT.value, Integer)).label("sent"),
            func.sum(func.cast(EmailLog.status == EmailDeliveryStatus.FAILED.value, Integer)).label("failed"),
            func.sum(func.cast(EmailLog.is_test_mode == True, Integer)).label("test_mode"),
        )
        
        # Apply filters
        if email_type:
            query = query.where(EmailLog.email_type == email_type)
        if start_date:
            query = query.where(EmailLog.created_at >= start_date)
        if end_date:
            query = query.where(EmailLog.created_at <= end_date)
        
        result = await db.execute(query)
        row = result.one()
        
        return {
            "total": row.total or 0,
            "sent": row.sent or 0,
            "failed": row.failed or 0,
            "test_mode": row.test_mode or 0,
            "success_rate": round((row.sent / row.total * 100), 2) if row.total else 0,
        }
    
    @staticmethod
    async def get_failed_emails(
        db: AsyncSession,
        limit: int = 50,
        email_type: Optional[str] = None,
    ) -> list[EmailLog]:
        """
        Retrieve failed email deliveries for debugging.
        
        Args:
            db: Database session
            limit: Max records to return
            email_type: Optional filter by email type
        
        Returns:
            List[EmailLog]: Failed email records
        """
        query = (
            select(EmailLog)
            .where(EmailLog.status == EmailDeliveryStatus.FAILED.value)
            .order_by(EmailLog.created_at.desc())
            .limit(limit)
        )
        
        if email_type:
            query = query.where(EmailLog.email_type == email_type)
        
        result = await db.execute(query)
        return list(result.scalars().all())
    
    @staticmethod
    async def log_batch_summary(
        db: AsyncSession,
        batch_id: str,
        email_type: str,
        total_count: int,
        successful_count: int,
        failed_count: int,
        is_test_mode: bool = False,
    ) -> None:
        """
        Log a summary entry for bulk email operations.
        
        Args:
            db: Database session
            batch_id: Batch identifier
            email_type: Email type
            total_count: Total emails in batch
            successful_count: Successfully sent count
            failed_count: Failed count
            is_test_mode: Whether batch was sent in test mode
        """
        summary_log = EmailLog(
            email_id=f"{batch_id}_summary",
            batch_id=batch_id,
            recipient_email="batch_summary",
            subject=f"Batch Summary: {batch_id}",
            email_type=email_type,
            status="sent" if failed_count == 0 else "partial",
            is_test_mode=is_test_mode,
            metadata={
                "total": total_count,
                "successful": successful_count,
                "failed": failed_count,
                "is_summary": True,
            },
            sent_at=datetime.utcnow(),
        )
        
        db.add(summary_log)
        await db.commit()
        
        logger.info(
            f"Batch summary logged: batch_id={batch_id}, "
            f"total={total_count}, successful={successful_count}, failed={failed_count}"
        )
