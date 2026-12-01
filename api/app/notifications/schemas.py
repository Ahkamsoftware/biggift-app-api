from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict
from app.notifications.enums import (
    NotificationType,
    NotificationStatus,
    NotificationChannel,
)


class NotificationRead(BaseModel):
    id: int
    type: NotificationType
    channel: NotificationChannel
    status: NotificationStatus
    subject: Optional[str] = None
    content: Optional[str] = None
    is_read: bool
    read_at: Optional[datetime] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class NotificationMarkRead(BaseModel):
    notification_ids: list[int]


class ProviderWebhookPayload(BaseModel):
    """
    Generic webhook schema for provider callbacks.
    E.g. SendGrid Event Webhook or SMTP provider webhook.
    """

    provider_message_id: str
    event: str  # e.g., 'delivered', 'bounce', 'failed'
    timestamp: datetime
    reason: Optional[str] = None
