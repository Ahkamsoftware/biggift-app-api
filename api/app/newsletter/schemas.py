from datetime import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr


class SubscriberBase(BaseModel):
    email: EmailStr
    source: str = "footer"


class SubscriberCreate(SubscriberBase):
    pass


class SubscriberResponse(SubscriberBase):
    id: int
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True
