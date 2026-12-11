from typing import Annotated, Any, Optional, Dict, List
from pydantic import AfterValidator, BaseModel, Field
from datetime import datetime, timezone


def _as_utc(value: datetime) -> datetime:
    """DB timestamps are stored as naive UTC (server timezone is UTC).

    Mark them as UTC so they serialize with a 'Z' / +00:00 suffix; otherwise
    browsers parse them as local time and show them hours off.
    """
    if value is not None and value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value


UTCDatetime = Annotated[datetime, AfterValidator(_as_utc)]


class SystemSettingBase(BaseModel):
    key: str = Field(..., description="Unique setting key")
    value: Any = Field(..., description="JSON-serializable setting value")
    group: str = Field(
        ..., description="Grouping for the setting (e.g. SMTP, SECURITY)"
    )
    description: Optional[str] = None
    is_secret: bool = False


class SystemSettingCreate(SystemSettingBase):
    pass


class SystemSettingUpdate(BaseModel):
    value: Any = None
    description: Optional[str] = None
    is_secret: Optional[bool] = None


class SystemSettingResponse(SystemSettingBase):
    id: int
    created_at: UTCDatetime
    updated_at: UTCDatetime

    class Config:
        from_attributes = True


class SystemSettingsGroup(BaseModel):
    group: str
    settings: List[SystemSettingResponse]


class TaskResponse(BaseModel):
    """Generic background task status response."""

    task_id: str
    task_type: str
    status: str
    result_url: Optional[str] = None
    error_message: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
