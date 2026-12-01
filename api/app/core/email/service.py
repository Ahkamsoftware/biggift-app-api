"""
Email Service - SMTP Integration (FastAPI-Mail)

Production-ready email service with SMTP integration via FastAPI-Mail,
test mode support, and comprehensive error handling.
"""

import logging
import time
import uuid
from typing import Optional, List, Dict, Any
from datetime import datetime

from fastapi import HTTPException, status

from app.core.email.config import email_config
from app.core.email.schemas import (
    EmailRequest,
    EmailResponse,
    BulkEmailRequest,
    BulkEmailResponse,
    EmailDeliveryStatus,
)
from app.utils.email import send_email

logger = logging.getLogger(__name__)


class EmailError(Exception):
    """Custom exception for Email errors"""
    def __init__(self, message: str, status_code: Optional[int] = None, response_data: Optional[Dict] = None):
        self.message = message
        self.status_code = status_code
        self.response_data = response_data
        super().__init__(self.message)


class EmailService:
    """
    Enterprise email service with SMTP integration via FastAPI-Mail.
    
    Features:
    - Test mode routing (send to test recipient instead of actual)
    - Bulk sending support
    - Comprehensive error handling
    - Delivery status tracking
    """
    
    def __init__(self):
        self.max_retries = email_config.EMAIL_MAX_RETRIES
        self.retry_delay = email_config.EMAIL_RETRY_DELAY_SECONDS
    
    def _build_email_payload(
        self,
        email_request: EmailRequest,
        test_mode: bool = False,
        test_recipient: Optional[str] = None,
    ) -> Dict[str, Any]:
        """
        Build email payload from EmailRequest.
        
        Args:
            email_request: Email request data
            test_mode: If True, override recipient with test email
            test_recipient: Test recipient email (for test mode)
        
        Returns:
            Dict: Email payload
        """
        # Determine recipient
        if test_mode:
            actual_recipient = test_recipient or email_config.EMAIL_TEST_RECIPIENT
            if not actual_recipient:
                raise ValueError(
                    "Test mode enabled but no test recipient provided"
                )
            to_email = actual_recipient
            
            # Add test mode indicator to subject
            subject = f"[TEST MODE] {email_request.subject}"
            
            # Add banner to HTML body
            test_banner = f"""
            <div style="background-color: #fff3cd; border: 2px solid #ffc107; padding: 15px; margin-bottom: 20px; border-radius: 5px;">
                <strong>⚠️ TEST MODE</strong><br>
                This email was sent in test mode.<br>
                <strong>Original recipient:</strong> {email_request.to}
            </div>
            """
            html_body = test_banner + email_request.html_body
        else:
            to_email = email_request.to
            subject = email_request.subject
            html_body = email_request.html_body
        
        return {
            "to": [to_email],
            "subject": subject,
            "html": html_body,
            "text": email_request.text_body,
        }
    
    async def send_email(
        self,
        email_request: EmailRequest,
        test_mode: bool = False,
        test_recipient: Optional[str] = None,
    ) -> EmailResponse:
        """
        Send a single email.
        
        Args:
            email_request: Email data
            test_mode: If True, send to test recipient instead
            test_recipient: Override test recipient (takes precedence)
        
        Returns:
            EmailResponse: Delivery result
        """
        start_time = time.time()
        
        # Override with global test mode if enabled
        if email_config.EMAIL_TEST_MODE_ENABLED:
            test_mode = True
        
        try:
            # Build payload
            payload = self._build_email_payload(
                email_request,
                test_mode=test_mode,
                test_recipient=test_recipient,
            )
            
            # Send via FastAPI-Mail utility
            success = await send_email(
                subject=payload["subject"],
                recipients=payload["to"],
                body=payload["html"] or payload["text"],
                html=bool(payload["html"])
            )
            
            duration_ms = int((time.time() - start_time) * 1000)
            
            if success:
                logger.info(
                    f"Email sent successfully in {duration_ms}ms",
                    extra={
                        "recipient": payload["to"][0],
                        "test_mode": test_mode,
                        "duration_ms": duration_ms,
                    }
                )
                
                return EmailResponse(
                    email_id=f"smtp_{uuid.uuid4().hex[:16]}",
                    recipient=payload["to"][0],
                    status=EmailDeliveryStatus.SENT,
                    sent_at=datetime.utcnow(),
                )
            else:
                raise EmailError("FastAPI-Mail failed to send email")
        
        except Exception as e:
            duration_ms = int((time.time() - start_time) * 1000)
            
            logger.exception(
                f"Unexpected email error after {duration_ms}ms: {str(e)}",
                extra={
                    "recipient": email_request.to,
                    "test_mode": test_mode,
                }
            )
            
            return EmailResponse(
                email_id=f"error_{uuid.uuid4().hex[:8]}",
                recipient=email_request.to,
                status=EmailDeliveryStatus.FAILED,
                error_message=f"Unexpected error: {str(e)}",
                sent_at=datetime.utcnow(),
            )
    
    async def send_bulk(
        self,
        bulk_request: BulkEmailRequest,
        test_mode: bool = False,
        test_recipient: Optional[str] = None,
    ) -> BulkEmailResponse:
        """
        Send multiple emails in bulk.
        
        IMPORTANT: In test mode, sends only ONE preview email (not per-employee).
        
        Args:
            bulk_request: Bulk email request
            test_mode: If True, send only ONE test email with preview
            test_recipient: Test recipient email
        
        Returns:
            BulkEmailResponse: Aggregated results
        """
        batch_id = f"batch_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}_{uuid.uuid4().hex[:8]}"
        
        logger.info(
            f"Starting bulk email send: batch_id={batch_id}, count={len(bulk_request.emails)}, test_mode={test_mode}"
        )
        
        # TEST MODE: Send only ONE preview email
        if test_mode:
            if not bulk_request.emails:
                raise ValueError("Bulk request must contain at least one email")
            
            # Take first email as preview
            first_email = bulk_request.emails[0]
            
            # Add bulk context to subject
            first_email.subject = f"[BULK TEST - {len(bulk_request.emails)} recipients] {first_email.subject}"
            
            # Add bulk preview banner
            bulk_banner = f"""
            <div style="background-color: #d1ecf1; border: 2px solid #0c5460; padding: 15px; margin-bottom: 20px; border-radius: 5px;">
                <strong>📧 BULK EMAIL TEST MODE</strong><br>
                This is a preview of a bulk email campaign.<br>
                <strong>Total recipients:</strong> {len(bulk_request.emails)}<br>
                <strong>Showing preview for:</strong> {first_email.to}
            </div>
            """
            first_email.html_body = bulk_banner + first_email.html_body
            
            # Send preview
            preview_result = await self.send_email(
                first_email,
                test_mode=True,
                test_recipient=test_recipient,
            )
            
            logger.info(
                f"Bulk test mode: Sent preview email only (batch_id={batch_id})"
            )
            
            return BulkEmailResponse(
                batch_id=batch_id,
                total=len(bulk_request.emails),
                successful=1 if preview_result.status == EmailDeliveryStatus.SENT else 0,
                failed=0 if preview_result.status == EmailDeliveryStatus.SENT else 1,
                results=[preview_result],
            )
        
        # PRODUCTION MODE: Send to all recipients
        results: List[EmailResponse] = []
        
        for email_request in bulk_request.emails:
            result = await self.send_email(
                email_request,
                test_mode=False,
                test_recipient=None,
            )
            results.append(result)
            
            # Small delay between emails
            time.sleep(0.1)
        
        # Aggregate results
        successful = sum(1 for r in results if r.status == EmailDeliveryStatus.SENT)
        failed = sum(1 for r in results if r.status == EmailDeliveryStatus.FAILED)
        
        logger.info(
            f"Bulk email completed: batch_id={batch_id}, successful={successful}, failed={failed}"
        )
        
        return BulkEmailResponse(
            batch_id=batch_id,
            total=len(bulk_request.emails),
            successful=successful,
            failed=failed,
            results=results,
        )
    
    async def send_employee_invite(
        self,
        employee_email: str,
        employee_name: str,
        vendor_name: str,
        setup_link: str,
        expiry_hours: int = 72,
        test_mode: bool = False,
        test_recipient: Optional[str] = None,
    ) -> EmailResponse:
        """
        Send employee invite email using template.
        
        Args:
            employee_email: Employee email address
            employee_name: Employee full name
            vendor_name: Vendor/company name
            setup_link: Password setup link with token
            expiry_hours: Token expiry duration
            test_mode: If True, send to test recipient
            test_recipient: Test recipient email
        
        Returns:
            EmailResponse: Delivery result
        """
        from app.core.email.templates import EmailTemplateService
        
        # Render template
        html_body, text_body = EmailTemplateService.render_employee_invite(
            employee_name=employee_name,
            vendor_name=vendor_name,
            setup_link=setup_link,
            expiry_hours=expiry_hours,
        )
        
        # Build email request
        email_request = EmailRequest(
            to=employee_email,
            subject=f"You're Invited to Join {vendor_name}",
            html_body=html_body,
            text_body=text_body,
            tags={
                "type": "employee_invite",
                "vendor": vendor_name,
                "test_mode": str(test_mode),
            },
        )
        
        # Send email
        return await self.send_email(
            email_request,
            test_mode=test_mode,
            test_recipient=test_recipient,
        )

    async def send_generated_credentials(
        self,
        employee_email: str,
        employee_name: str,
        vendor_name: str,
        password: str,
        test_mode: bool = False,
        test_recipient: Optional[str] = None,
    ) -> EmailResponse:
        """
        Send generated credentials email using template.
        """
        from app.core.email.templates import EmailTemplateService
        
        # Build login link
        login_link = f"{email_config.FRONTEND_BASE_URL}/login"

        # Render template
        html_body, text_body = EmailTemplateService.render_generated_credentials(
            employee_name=employee_name,
            vendor_name=vendor_name,
            login_email=employee_email,
            password=password,
            login_link=login_link,
        )
        
        # Build email request
        email_request = EmailRequest(
            to=employee_email,
            subject=f"Welcome to {vendor_name} - Your Account Credentials",
            html_body=html_body,
            text_body=text_body,
            tags={
                "type": "generated_credentials",
                "vendor": vendor_name,
                "test_mode": str(test_mode),
            },
        )
        
        # Send email
        return await self.send_email(
            email_request,
            test_mode=test_mode,
            test_recipient=test_recipient,
        )

    async def send_otp_email(self, to: str, otp_code: str) -> EmailResponse:
        """
        Send a password reset OTP email.
        """
        subject = f"{otp_code} is your BigGift password reset code"
        html_content = f"""
        <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #eee; border-radius: 10px;">
            <h2 style="color: #333;">Password Reset Request</h2>
            <p>Hello,</p>
            <p>You requested to reset your password. Use the following code to complete the process:</p>
            <div style="background: #f4f4f4; padding: 15px; text-align: center; border-radius: 5px; margin: 20px 0;">
                <h1 style="letter-spacing: 5px; color: #000; margin: 0;">{otp_code}</h1>
            </div>
            <p>This code is valid for 10 minutes. If you did not request this, please ignore this email.</p>
            <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
            <p style="font-size: 12px; color: #888;">BigGift Platform - Dynamic Settings Enabled</p>
        </div>
        """
        
        email_request = EmailRequest(
            to=to,
            subject=subject,
            html_body=html_content,
            tags={"type": "otp"}
        )
        
        return await self.send_email(email_request)

    def get_health_status(self) -> Dict[str, Any]:
        """
        Get email service health status.
        
        Returns:
            Dict: Health status information
        """
        return {
            "service": "email",
            "status": "healthy",
            "provider": "smtp",
            "test_mode_enabled": email_config.EMAIL_TEST_MODE_ENABLED,
        }


# Singleton instance
email_service = EmailService()
