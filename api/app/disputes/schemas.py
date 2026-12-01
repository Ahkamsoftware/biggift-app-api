"""
Dispute Schemas

Pydantic models for request/response validation.
"""

from typing import Optional, List
from datetime import datetime
from pydantic import BaseModel, HttpUrl, Field
from app.disputes.enums import DisputeCategory, DisputeStatus, DisputeResolution


class DisputeEvidenceBase(BaseModel):
    file_url: str
    description: Optional[str] = None
    file_type: Optional[str] = None


class DisputeEvidenceCreate(DisputeEvidenceBase):
    pass


class DisputeEvidenceResponse(DisputeEvidenceBase):
    id: int
    created_at: datetime
    uploaded_by_user_id: int

    class Config:
        from_attributes = True


class DisputeCreate(BaseModel):
    order_id: int
    order_item_id: Optional[int] = None
    category: DisputeCategory
    description: str = Field(..., min_length=20, max_length=1000)
    evidence: List[DisputeEvidenceCreate] = []


class DisputeUpdate(BaseModel):
    description: Optional[str] = None


class DisputeResolutionCreate(BaseModel):
    resolution: DisputeResolution
    resolution_notes: str
    refund_amount: Optional[float] = None


class DisputeResponse(BaseModel):
    id: int
    case_id: str
    order_id: int
    order_item_id: Optional[int]
    category: DisputeCategory
    status: DisputeStatus
    description: str
    created_at: datetime
    updated_at: datetime
    resolved_at: Optional[datetime]
    resolution: Optional[DisputeResolution]
    resolution_notes: Optional[str]
    refund_amount: Optional[float]

    evidence: List[DisputeEvidenceResponse] = []

    class Config:
        from_attributes = True


class DisputeEventResponse(BaseModel):
    id: int
    event_type: str
    comment: Optional[str]
    created_at: datetime
    actor_user_id: Optional[int]

    class Config:
        from_attributes = True
