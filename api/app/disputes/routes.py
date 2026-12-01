"""
Dispute API Routes

Endpoints for managing disputes.
"""

from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.auth.dependencies import get_current_user, get_current_active_user
from app.users.models import User
from app.disputes.schemas import (
    DisputeCreate,
    DisputeResponse,
    DisputeEvidenceCreate,
    DisputeEvidenceResponse,
    DisputeResolutionCreate,
)
from app.disputes.service import DisputeService
from app.disputes.models import OrderDispute

router = APIRouter(prefix="/disputes", tags=["ADMIN - DISPUTES"])


def get_dispute_service(db: AsyncSession = Depends(get_session)) -> DisputeService:
    return DisputeService(db)


@router.post("/", response_model=DisputeResponse, status_code=status.HTTP_201_CREATED)
async def raise_dispute(
    dispute_in: DisputeCreate,
    current_user: User = Depends(get_current_active_user),
    service: DisputeService = Depends(get_dispute_service),
):
    """
    Raise a new dispute for an order.
    """
    return await service.create_dispute(current_user.id, dispute_in)


@router.get("/{dispute_id}", response_model=DisputeResponse)
async def get_dispute(
    dispute_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Get dispute details. Users can only see their own. Admins can see all.
    """
    dispute = await db.get(OrderDispute, dispute_id)
    if not dispute:
        raise HTTPException(status_code=404, detail="Dispute not found")

    if dispute.created_by_user_id != current_user.id:
        # Allow admins to view any dispute
        if not current_user.is_superuser:
            raise HTTPException(
                status_code=403, detail="Not authorized to view this dispute"
            )

    return dispute


@router.post("/{dispute_id}/evidence", response_model=DisputeEvidenceResponse)
async def add_evidence(
    dispute_id: int,
    evidence_in: DisputeEvidenceCreate,
    current_user: User = Depends(get_current_active_user),
    service: DisputeService = Depends(get_dispute_service),
):
    """
    Add evidence to an existing dispute.
    """
    return await service.add_evidence(dispute_id, current_user.id, evidence_in)


@router.post("/{dispute_id}/resolve", response_model=DisputeResponse)
async def resolve_dispute(
    dispute_id: int,
    resolution_in: DisputeResolutionCreate,
    current_user: User = Depends(get_current_active_user),
    service: DisputeService = Depends(get_dispute_service),
):
    """
    Resolve a dispute (Admin/Support only).
    """
    return await service.resolve_dispute(dispute_id, current_user.id, resolution_in)
