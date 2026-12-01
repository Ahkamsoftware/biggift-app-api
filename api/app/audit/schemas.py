from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict

# ============================================================================
# Audit Log Schemas
# ============================================================================


class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    action: str  # maps to action in DB
    user_id: int | None
    user_email: str | None
    required_permission: str | None
    user_permissions: list | None
    resource_type: str | None
    resource_id: str | None
    endpoint: str | None
    ip_address: str | None
    user_agent: str | None
    vendor_id: int | None
    request_id: str | None
    created_at: datetime  # maps to created_at in DB


class AuditLogQuery(BaseModel):
    user_id: int | None = None
    vendor_id: int | None = None
    event: str | None = None
    required_permission: str | None = None
    start_date: datetime | None = None
    end_date: datetime | None = None
    limit: int = Field(default=100, ge=1, le=1000)
    cursor: int | None = Field(
        default=None, description="Cursor for pagination (id of the last requested log)"
    )
