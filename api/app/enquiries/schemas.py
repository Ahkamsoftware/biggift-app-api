from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, EmailStr, Field
from app.enquiries.enums import EnquiryStatus, EnquiryPriority


# --- Enquiry Schemas ---


class EnquiryBase(BaseModel):
    full_name: str = Field(..., max_length=255)
    email: EmailStr
    phone_number: str = Field(..., max_length=20)
    company_name: Optional[str] = Field(None, max_length=255)
    subject: str = Field(..., max_length=255)
    message: str


class EnquiryCreate(EnquiryBase):
    pass


class EnquiryUpdate(BaseModel):
    status: Optional[EnquiryStatus] = None
    priority: Optional[EnquiryPriority] = None
    assigned_to: Optional[int] = None


class EnquiryReplyRead(BaseModel):
    id: int
    subject: str
    message: str
    admin_id: int
    created_at: datetime

    class Config:
        from_attributes = True


class EnquiryRead(EnquiryBase):
    id: int
    vendor_id: Optional[int]
    status: EnquiryStatus
    priority: EnquiryPriority
    assigned_to: Optional[int]
    created_at: datetime
    updated_at: datetime
    replies: List[EnquiryReplyRead] = []

    class Config:
        from_attributes = True


class EnquiryList(BaseModel):
    id: int
    vendor_id: Optional[int]
    full_name: str
    email: str
    subject: str
    status: EnquiryStatus
    priority: EnquiryPriority
    assigned_to: Optional[int]
    created_at: datetime

    class Config:
        from_attributes = True


# --- Reply Schemas ---


class ReplyCreate(BaseModel):
    message: str


class ReplyRead(EnquiryReplyRead):
    pass
