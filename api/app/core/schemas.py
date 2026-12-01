from typing import Any, Optional, Dict, List
from pydantic import BaseModel, Field
from datetime import datetime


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
    created_at: datetime
    updated_at: datetime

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
