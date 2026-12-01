"""
Email Schemas

Pydantic models for email operations including requests, responses,
and delivery tracking.
"""

from datetime import datetime
from enum import Enum
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, EmailStr, Field


class EmailDeliveryStatus(str, Enum):
    """Email delivery status tracking"""

    PENDING = "pending"
    SENT = "sent"
    FAILED = "failed"
    QUEUED = "queued"


class EmailRequest(BaseModel):
    """Single email request"""

    to: EmailStr
    subject: str = Field(..., min_length=1, max_length=998)
    html_body: str = Field(..., min_length=1)
    text_body: Optional[str] = None
    reply_to: Optional[EmailStr] = None
    cc: Optional[List[EmailStr]] = None
    bcc: Optional[List[EmailStr]] = None
    tags: Optional[Dict[str, str]] = Field(
        None,
        description="Metadata tags for tracking (e.g., {'type': 'employee_invite'})",
    )


class EmailResponse(BaseModel):
    """Single email delivery response"""

    email_id: str = Field(..., description="Unique email ID from provider")
    recipient: EmailStr
    status: EmailDeliveryStatus
    provider_response: Optional[Dict[str, Any]] = None
    error_message: Optional[str] = None
    sent_at: datetime = Field(default_factory=datetime.utcnow)


class BulkEmailRequest(BaseModel):
    """Bulk email request"""

    emails: List[EmailRequest] = Field(..., max_length=500)
    batch_name: Optional[str] = None


class BulkEmailResponse(BaseModel):
    """Bulk email delivery response"""

    batch_id: str
    total: int
    successful: int
    failed: int
    results: List[EmailResponse]


class EmployeeInviteEmailContext(BaseModel):
    """Context data for employee invite email template"""

    employee_name: str
    employee_email: EmailStr
    vendor_name: str
    setup_link: str
    expiry_hours: int = 72
    platform_name: str = "BigGift"
    support_email: EmailStr = "support@biggift.com"

    # Test mode flag
    is_test_mode: bool = False
    actual_recipient_email: Optional[EmailStr] = (
        None  # Original employee email for test preview
    )
