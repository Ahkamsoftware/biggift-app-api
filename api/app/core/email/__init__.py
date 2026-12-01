"""
Email Module

Enterprise-grade email service infrastructure for employee invitations
and notifications with SMTP integration and test mode support.
"""

from app.core.email.service import EmailService, email_service
from app.core.email.templates import EmailTemplateService
from app.core.email.schemas import (
    EmailRequest,
    EmailResponse,
    BulkEmailRequest,
    BulkEmailResponse,
    EmailDeliveryStatus,
)

__all__ = [
    "EmailService",
    "email_service",
    "EmailTemplateService",
    "EmailRequest",
    "EmailResponse",
    "BulkEmailRequest",
    "BulkEmailResponse",
    "EmailDeliveryStatus",
]
