"""
Email Module Forwarder

This file is a bridge to the app/core/email/ package to resolve import 
ambiguities and maintain backward compatibility.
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
