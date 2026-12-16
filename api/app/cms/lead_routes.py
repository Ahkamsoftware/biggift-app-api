"""
Lead & Enquiry API Routes
"""

from typing import List, Optional, Dict
from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.core.db import get_session
from app.auth.dependencies import get_optional_current_user, get_current_user
from app.rbac.dependencies import require_permission
from app.core import permissions
from app.users.models import User
from app.cms.models import Lead, LeadEnquiry
from app.cms.enums import LeadStatus, LeadEnquiryStatus, LeadEnquiryType
from app.cms.schemas import (
    LeadCapture,
    LeadResponse,
    LeadAssign,
    LeadStatusUpdate,
    LeadEnquiryCreate,
    LeadEnquiryResponse,
    LeadEnquiryAssign,
    LeadEnquiryStatusUpdate,
    LeadConversionResponse,
)
from app.cms.lead_service import LeadService


router = APIRouter(prefix="/leads", tags=["ADMIN - CMS LEADS & ENQUIRIES"])


# ============================================================================
# Lead Endpoints
# ============================================================================


@router.post(
    "/capture", response_model=LeadResponse, status_code=status.HTTP_201_CREATED
)
async def capture_lead(
    lead_data: LeadCapture,
    request: Request,
    db: AsyncSession = Depends(get_session),
    current_user: Optional[User] = Depends(get_optional_current_user),
):
    """
    Capture a lead (public endpoint, no auth required).
    """
    try:
        # Extract request metadata
        ip_address = request.client.host if request.client else None
        user_agent = request.headers.get("user-agent")
        referrer = request.headers.get("referer")

        # Build UTM params (exclude None values and type as Dict[str, str])
        utm_params: Dict[str, str] = {
            k: v
            for k, v in {
                "utm_source": lead_data.utm_source,
                "utm_medium": lead_data.utm_medium,
                "utm_campaign": lead_data.utm_campaign,
                "utm_term": lead_data.utm_term,
                "utm_content": lead_data.utm_content,
            }.items()
            if v is not None
        }

        lead = await LeadService.capture_lead(
            db=db,
            source=lead_data.source,
            name=lead_data.name,
            email=lead_data.email,
            phone=lead_data.phone,
            consent_given=lead_data.consent_given,
            content_id=lead_data.content_id,
            user_id=current_user.id if current_user else None,
            company=lead_data.company,
            designation=lead_data.designation,
            message=lead_data.message,
            ip_address=ip_address,
            user_agent=user_agent,
            referrer=referrer,
            utm_params=utm_params,
        )

        return lead
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/", response_model=List[LeadResponse])
@require_permission(permissions.LEAD_READ)
async def list_leads(
    status: Optional[LeadStatus] = Query(None),
    source: Optional[str] = Query(None),
    assigned_to: Optional[int] = Query(None),
    limit: int = Query(50, le=100),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """List leads with filtering (Requires: LEAD_READ)."""
    leads = await LeadService.get_leads(
        db=db,
        status=status,
        source=source,
        assigned_to=assigned_to,
        limit=limit,
        offset=offset,
    )
    return leads


@router.get("/export")
@require_permission(permissions.LEAD_EXPORT)
async def export_leads(
    status: Optional[LeadStatus] = Query(None),
    source: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """Export leads to CSV (Requires: LEAD_EXPORT)."""
    import io
    import csv

    leads = await LeadService.get_leads(
        db=db,
        status=status,
        source=source,
        limit=5000,  # Higher limit for export
    )

    output = io.StringIO()
    writer = csv.writer(output)

    # Header
    writer.writerow(
        ["ID", "Name", "Email", "Phone", "Company", "Source", "Status", "Created At"]
    )

    for lead in leads:
        writer.writerow(
            [
                lead.id,
                lead.name,
                lead.email,
                lead.phone,
                lead.company,
                lead.source,
                lead.status.value if hasattr(lead.status, "value") else lead.status,
                lead.created_at.isoformat(),
            ]
        )

    output.seek(0)

    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=leads_export.csv"},
    )


@router.post("/{lead_id}/assign", response_model=LeadResponse)
@require_permission(permissions.LEAD_ASSIGN)
async def assign_lead(
    lead_id: int,
    assign_data: LeadAssign,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Assign lead to user.

    Requires: LEAD_ASSIGN permission
    """
    stmt = select(Lead).where(Lead.id == lead_id)
    result = await db.execute(stmt)
    lead = result.scalar_one_or_none()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")

    stmt = select(User).where(User.id == assign_data.assignee_id)
    result = await db.execute(stmt)
    assignee = result.scalar_one_or_none()
    if not assignee:
        raise HTTPException(status_code=404, detail="Assignee not found")

    lead = await LeadService.assign_lead(db=db, lead=lead, assignee=assignee)
    return lead


@router.put("/{lead_id}/status", response_model=LeadResponse)
@require_permission(permissions.LEAD_UPDATE)
async def update_lead_status(
    lead_id: int,
    status_data: LeadStatusUpdate,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Update lead status.

    Requires: LEAD_UPDATE permission
    """
    stmt = select(Lead).where(Lead.id == lead_id)
    result = await db.execute(stmt)
    lead = result.scalar_one_or_none()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")

    lead = await LeadService.update_lead_status(
        db=db, lead=lead, status=status_data.status
    )
    return lead


@router.post("/{lead_id}/convert", response_model=LeadConversionResponse)
@require_permission(permissions.LEAD_CONVERT)
async def convert_lead(
    lead_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Convert lead to a registered user.

    Requires: LEAD_CONVERT permission
    """
    try:
        result = await LeadService.convert_lead_to_user(db=db, lead_id=lead_id)
        return result
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


# ============================================================================
# Lead Enquiry Endpoints
# ============================================================================


@router.post(
    "/enquiries", response_model=LeadEnquiryResponse, status_code=status.HTTP_201_CREATED
)
async def create_lead_enquiry(
    enquiry_data: LeadEnquiryCreate,
    db: AsyncSession = Depends(get_session),
    current_user: Optional[User] = Depends(get_current_user),
):
    """
    Create lead enquiry from lead.

    Can be called by public users or authenticated users.
    """
    try:
        enquiry = await LeadService.create_lead_enquiry(
            db=db,
            lead_id=enquiry_data.lead_id,
            enquiry_type=enquiry_data.enquiry_type,
            subject=enquiry_data.subject,
            message=enquiry_data.message,
            budget_range=enquiry_data.budget_range,
            timeline=enquiry_data.timeline,
            attachments=enquiry_data.attachments,
        )
        return enquiry
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/enquiries", response_model=List[LeadEnquiryResponse])
@require_permission(permissions.LEAD_READ)
async def list_lead_enquiries(
    status: Optional[LeadEnquiryStatus] = Query(None),
    enquiry_type: Optional[LeadEnquiryType] = Query(None),
    assigned_to: Optional[int] = Query(None),
    limit: int = Query(50, le=100),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    List lead enquiries with filtering.

    Requires: LEAD_READ permission
    """
    enquiries = await LeadService.get_lead_enquiries(
        db=db,
        status=status,
        enquiry_type=enquiry_type,
        assigned_to=assigned_to,
        limit=limit,
        offset=offset,
    )
    return enquiries


@router.get("/enquiries/{enquiry_id}", response_model=LeadEnquiryResponse)
@require_permission(permissions.LEAD_READ)
async def get_lead_enquiry(
    enquiry_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Get lead enquiry by ID.

    Requires: LEAD_READ permission
    """
    stmt = select(LeadEnquiry).where(LeadEnquiry.id == enquiry_id)
    result = await db.execute(stmt)
    enquiry = result.scalar_one_or_none()
    if not enquiry:
        raise HTTPException(status_code=404, detail="Enquiry not found")

    return enquiry


@router.post("/enquiries/{enquiry_id}/assign", response_model=LeadEnquiryResponse)
@require_permission(permissions.LEAD_ASSIGN)
async def assign_lead_enquiry(
    enquiry_id: int,
    assign_data: LeadEnquiryAssign,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Assign lead enquiry to user.

    Requires: LEAD_ASSIGN permission
    """
    stmt = select(LeadEnquiry).where(LeadEnquiry.id == enquiry_id)
    result = await db.execute(stmt)
    enquiry = result.scalar_one_or_none()
    if not enquiry:
        raise HTTPException(status_code=404, detail="Enquiry not found")

    stmt = select(User).where(User.id == assign_data.assignee_id)
    result = await db.execute(stmt)
    assignee = result.scalar_one_or_none()
    if not assignee:
        raise HTTPException(status_code=404, detail="Assignee not found")

    enquiry = await LeadService.assign_lead_enquiry(
        db=db, lead_enquiry=enquiry, assignee=assignee
    )
    return enquiry


@router.put("/enquiries/{enquiry_id}/status", response_model=LeadEnquiryResponse)
@require_permission(permissions.LEAD_UPDATE)
async def update_lead_enquiry_status(
    enquiry_id: int,
    status_data: LeadEnquiryStatusUpdate,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Update lead enquiry status.

    Requires: LEAD_UPDATE permission
    """
    stmt = select(LeadEnquiry).where(LeadEnquiry.id == enquiry_id)
    result = await db.execute(stmt)
    enquiry = result.scalar_one_or_none()
    if not enquiry:
        raise HTTPException(status_code=404, detail="Enquiry not found")

    enquiry = await LeadService.update_lead_enquiry_status(
        db=db, lead_enquiry=enquiry, status=status_data.status
    )
    return enquiry


@router.post("/enquiries/{enquiry_id}/respond", response_model=LeadEnquiryResponse)
@require_permission(permissions.LEAD_UPDATE)
async def record_lead_enquiry_response(
    enquiry_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Record that lead enquiry was responded to.

    Requires: LEAD_UPDATE permission
    """
    stmt = select(LeadEnquiry).where(LeadEnquiry.id == enquiry_id)
    result = await db.execute(stmt)
    enquiry = result.scalar_one_or_none()
    if not enquiry:
        raise HTTPException(status_code=404, detail="Enquiry not found")

    enquiry = await LeadService.record_lead_enquiry_response(db=db, lead_enquiry=enquiry)
    return enquiry


# Declared last so GET /enquiries and /export are not captured as a lead_id (was a 422).
@router.get("/{lead_id}", response_model=LeadResponse)
@require_permission(permissions.LEAD_READ)
async def get_lead(
    lead_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Get lead by ID.

    Requires: LEAD_READ permission
    """
    stmt = select(Lead).where(Lead.id == lead_id)
    result = await db.execute(stmt)
    lead = result.scalar_one_or_none()
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")

    return lead
