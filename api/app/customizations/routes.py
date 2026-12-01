"""
Customization API Routes

FastAPI routes for customization system.
Implements customer, admin, and vendor endpoints.
"""

from typing import List
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.core.db import get_session
from app.auth.dependencies import get_current_user
from app.rbac.dependencies import require_permission, require_any_permission
from app.customizations.schemas import (
    CustomizationDraftCreateRequest,
    CustomizationDraftUpdateRequest,
    CustomizationSubmitRequest,
    CustomizationApprovalRequest,
    CustomizationRejectionRequest,
    CustomizationResponse,
    CustomizationWithProofResponse,
    CustomizationHistoryResponse,
    DisputeEvidenceBundleResponse,
    BrandingAreaResponse,
)
from fastapi import APIRouter, Depends, HTTPException, status, Request, UploadFile, File
from app.core.storage import storage_service
import uuid
import os
from app.customizations.customization_service import (
    CustomizationService,
    CustomizationError,
)
from app.customizations.approval_service import ApprovalService, ApprovalError
from app.customizations.audit_service import CustomizationAuditService
from app.customizations.models import Customization, BrandingArea, VisualProof
from app.customizations.enums import CustomizationStatus
from app.users.models import User
from app.users.enums import UserType

router = APIRouter(prefix="/customizations", tags=["customizations"])


# Helper function to get user IP
def get_client_ip(request: Request) -> str:
    """Get client IP address from request."""
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        return forwarded.split(",")[0]
    return request.client.host if request.client else "unknown"


# Customer Endpoints


@router.get("/branding-areas/{product_id}", response_model=List[BrandingAreaResponse])
async def get_product_branding_areas(
    product_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Get available branding areas for a product.

    Customer endpoint to see customization options.
    """
    result = await db.execute(
        select(BrandingArea).where(
            BrandingArea.product_id == product_id, BrandingArea.is_active == True
        )
    )
    return result.scalars().all()

    return result.scalars().all()


@router.post("/upload", status_code=status.HTTP_201_CREATED)
async def upload_customization_file(
    request: Request,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    """
    Upload file for customization (e.g. Logo).
    Returns S3 Key and temporary URL.
    """
    if not file:
        raise HTTPException(status_code=400, detail="No file uploaded")

    # ✅ Validate filename
    if not file.filename:
        raise HTTPException(status_code=400, detail="Invalid file name")

    # ✅ Validate content type
    if not file.content_type:
        raise HTTPException(status_code=400, detail="Missing content type")

    # Validate file type (basic)
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Only image files are allowed")

    # Generate unique path
    ext = os.path.splitext(file.filename)[1]
    filename = f"{uuid.uuid4()}{ext}"
    user_id = current_user.id
    s3_key = f"uploads/user_{user_id}/{filename}"

    try:
        # file.file is a SpooledTemporaryFile, which behaves like a file object
        await storage_service.upload_file(
            file_obj=file.file, destination_path=s3_key, content_type=file.content_type
        )

        # return presigned URL for immediate viewing
        url = await storage_service.generate_presigned_url(s3_key)

        return {
            "file_path": s3_key,
            "file_name": file.filename,
            "content_type": file.content_type,
            "url": url,
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Upload failed: {str(e)}")


from app.customizations.schemas import SavedDesignCreateRequest, SavedDesignResponse
from app.customizations.models import SavedDesign

@router.post(
    "/saved-designs", response_model=SavedDesignResponse, status_code=status.HTTP_201_CREATED
)
async def create_saved_design(
    request_data: SavedDesignCreateRequest,
    request: Request,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Save a pre-order product design template for the user.
    """
    try:
        new_design = SavedDesign(
            user_id=current_user.id,
            product_id=request_data.product_id,
            color_selection=request_data.color_selection,
            customization_description=request_data.customization_description,
            zones_data=request_data.zones_data,
        )
        db.add(new_design)
        await db.commit()
        await db.refresh(new_design)
        return new_design
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to save design: {str(e)}")

from app.customizations.schemas import SavedDesignListResponse

@router.get(
    "/saved-designs", response_model=List[SavedDesignListResponse], status_code=status.HTTP_200_OK
)
async def get_saved_designs(
    request: Request,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Get all pre-order product design templates for the user.
    """
    try:
        stmt = (
            select(SavedDesign)
            .where(SavedDesign.user_id == current_user.id)
            .order_by(SavedDesign.created_at.desc())
        )
        result = await db.execute(stmt)
        designs = result.unique().scalars().all()
        return designs
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch saved designs: {str(e)}")

@router.delete(
    "/saved-designs/{design_id}", status_code=status.HTTP_204_NO_CONTENT
)
async def delete_saved_design(
    design_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Delete a specific pre-order product design template for the user.
    """
    try:
        stmt = select(SavedDesign).where(
            SavedDesign.id == design_id,
            SavedDesign.user_id == current_user.id
        )
        result = await db.execute(stmt)
        design = result.scalar_one_or_none()
        
        if not design:
            raise HTTPException(status_code=404, detail="Design not found or access denied")
            
        await db.delete(design)
        await db.commit()
    except HTTPException:
        raise
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to delete design: {str(e)}")


@router.post(
    "/draft", response_model=CustomizationResponse, status_code=status.HTTP_201_CREATED
)
async def create_customization_draft(
    request_data: CustomizationDraftCreateRequest,
    request: Request,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Create customization draft.

    Customer can edit draft until submission.
    """
    service = CustomizationService(db)

    try:
        customization = await service.create_customization_draft(
            order_id=request_data.order_id,
            order_item_id=request_data.order_item_id,
            branding_area_id=request_data.branding_area_id,
            content_type=request_data.content_type,
            user_id=current_user.id,
            user_role=current_user.user_type.value,
            user_ip=get_client_ip(request),
        )

        return customization

    except CustomizationError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.put("/{customization_id}", response_model=CustomizationResponse)
async def update_customization_draft(
    customization_id: int,
    request_data: CustomizationDraftUpdateRequest,
    request: Request,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Update customization draft.

    Only allowed in DRAFT status.
    """
    service = CustomizationService(db)

    try:
        customization = await service.update_customization_draft(
            customization_id=customization_id,
            logo_file_path=request_data.logo_file_path,
            logo_file_name=request_data.logo_file_name,
            logo_file_size_bytes=request_data.logo_file_size_bytes,
            logo_file_format=request_data.logo_file_format,
            logo_file_hash=request_data.logo_file_hash,
            text_content=request_data.text_content,
            text_font=request_data.text_font,
            text_color=request_data.text_color,
            placement_data=request_data.placement_data,
            user_id=current_user.id,
            user_role=current_user.user_type.value,
            user_ip=get_client_ip(request),
        )

        return customization

    except CustomizationError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.post(
    "/{customization_id}/submit", response_model=CustomizationWithProofResponse
)
async def submit_customization(
    customization_id: int,
    request: Request,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Submit customization for approval.
    """
    service = CustomizationService(db)

    try:
        customization, task_id = await service.submit_customization(
            customization_id=customization_id,
            user_id=current_user.id,
            user_role=current_user.user_type.value,
            user_ip=get_client_ip(request),
        )

        # Get branding area
        result = await db.execute(
            select(BrandingArea).where(
                BrandingArea.id == customization.branding_area_id
            )
        )
        branding_area = result.scalar_one_or_none()

        # Generate URLs for customization logo (if present)
        if customization.logo_file_path:
            customization.logo_url = await storage_service.generate_presigned_url(
                customization.logo_file_path
            )

        return {
            "customization": customization,
            "visual_proof": None,
            "task_id": task_id,
            "branding_area": branding_area,
        }

    except CustomizationError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/{customization_id}", response_model=CustomizationWithProofResponse)
async def get_customization(
    customization_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Get customization details.

    Customer can view their own customizations.
    """
    result = await db.execute(
        select(Customization).where(Customization.id == customization_id)
    )
    customization = result.scalar_one_or_none()

    if not customization:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Customization not found"
        )

    # Ownership check: Verify the customization belongs to the current user's order
    from app.orders.models import Order

    result_order = await db.execute(
        select(Order).where(Order.id == customization.order_id)
    )
    order = result_order.scalar_one_or_none()

    if order and order.user_id != current_user.id:
        # Allow admins to view any customization
        if not getattr(current_user, "is_superuser", False):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to view this customization",
            )

    # Get visual proof
    result = await db.execute(
        select(VisualProof).where(
            VisualProof.customization_id == customization_id,
            VisualProof.customization_version == customization.version,
        )
    )
    proof = result.scalar_one_or_none()

    # Get branding area
    result = await db.execute(
        select(BrandingArea).where(BrandingArea.id == customization.branding_area_id)
    )
    branding_area = result.scalar_one_or_none()

    # Generate URLs
    if customization.logo_file_path:
        customization.logo_url = await storage_service.generate_presigned_url(
            customization.logo_file_path
        )

    if proof and proof.proof_file_path:
        proof.proof_url = await storage_service.generate_presigned_url(
            proof.proof_file_path
        )

    return {
        "customization": customization,
        "visual_proof": proof,
        "branding_area": branding_area,
    }


# Admin Endpoints


@router.get("/admin/pending", response_model=List[CustomizationWithProofResponse])
@require_any_permission("CUSTOMIZATION:APPROVE", "CUSTOMIZATION:READ")
async def get_pending_approvals(
    request: Request,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Get all pending customization approvals.

    Admin/Vendor Admin only.
    """
    service = ApprovalService(db)

    # Filter by vendor if user is VENDOR_ADMIN
    vendor_id = None
    if current_user.user_type == UserType.VENDOR_ADMIN:
        # Get vendor_id from user's profile or tenant context
        from app.profiles.models import VendorProfile

        vendor_profile_result = await db.execute(
            select(VendorProfile).where(VendorProfile.user_id == current_user.id)
        )
        vendor_profile = vendor_profile_result.scalar_one_or_none()
        if vendor_profile:
            vendor_id = vendor_profile.vendor_id

    customizations = await service.get_pending_approvals(
        approver_role=current_user.user_type.value,
        # vendor_id=vendor_id
    )

    results = []
    for customization in customizations:
        # Get proof
        proof_result = await db.execute(
            select(VisualProof).where(
                VisualProof.customization_id == customization.id,
                VisualProof.customization_version == customization.version,
            )
        )
        proof = proof_result.scalar_one_or_none()

        # Get branding area
        ba_result = await db.execute(
            select(BrandingArea).where(
                BrandingArea.id == customization.branding_area_id
            )
        )
        branding_area = ba_result.scalar_one_or_none()

        # Generate URLs
        if customization.logo_file_path:
            customization.logo_url = await storage_service.generate_presigned_url(
                customization.logo_file_path
            )

        if proof and proof.proof_file_path:
            proof.proof_url = await storage_service.generate_presigned_url(
                proof.proof_file_path
            )

        results.append(
            {
                "customization": customization,
                "visual_proof": proof,
                "branding_area": branding_area,
            }
        )

    return results


@router.post("/{customization_id}/approve", response_model=CustomizationResponse)
@require_permission("CUSTOMIZATION:APPROVE")
async def approve_customization(
    customization_id: int,
    request_data: CustomizationApprovalRequest,
    request: Request,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Approve customization.
    """
    service = ApprovalService(db)

    try:
        # Check order integration? done in service or caller

        approval = await service.approve_customization(
            customization_id=customization_id,
            visual_proof_id=request_data.visual_proof_id,
            approver_user_id=current_user.id,
            approver_role=current_user.user_type.value,
            approver_ip=get_client_ip(request),
            approver_user_agent=request.headers.get("User-Agent", "unknown"),
            approval_notes=request_data.approval_notes,
        )

        # Get updated customization
        result = await db.execute(
            select(Customization).where(Customization.id == customization_id)
        )
        customization = result.scalar_one_or_none()

        return customization

    except ApprovalError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.post("/{customization_id}/reject", response_model=CustomizationResponse)
@require_permission("CUSTOMIZATION:REJECT")
async def reject_customization(
    customization_id: int,
    request_data: CustomizationRejectionRequest,
    request: Request,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Reject customization.
    """
    service = ApprovalService(db)

    try:
        approval = await service.reject_customization(
            customization_id=customization_id,
            rejection_reason=request_data.rejection_reason,
            rejector_user_id=current_user.id,
            rejector_role=current_user.user_type.value,
            rejector_ip=get_client_ip(request),
            rejector_user_agent=request.headers.get("User-Agent", "unknown"),
            rejection_notes=request_data.rejection_notes or "",
        )

        # Get updated customization
        result = await db.execute(
            select(Customization).where(Customization.id == customization_id)
        )
        customization = result.scalar_one_or_none()

        return customization

    except ApprovalError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))


@router.get("/{customization_id}/history", response_model=CustomizationHistoryResponse)
@require_permission("CUSTOMIZATION:AUDIT_READ")
async def get_customization_history(
    customization_id: int,
    request: Request,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Get complete customization history.
    """
    from app.customizations.models import CustomizationApproval

    result = await db.execute(
        select(Customization).where(Customization.id == customization_id)
    )
    customization = result.scalar_one_or_none()

    if not customization:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Customization not found"
        )

    # Proofs
    result = await db.execute(
        select(VisualProof).where(VisualProof.customization_id == customization_id)
    )
    proofs = result.scalars().all()

    # Approvals
    result = await db.execute(
        select(CustomizationApproval).where(
            CustomizationApproval.customization_id == customization_id
        )
    )
    approvals = result.scalars().all()

    audit_service = CustomizationAuditService(db)
    audit_logs = await audit_service.get_customization_history(customization_id)

    return {
        "customization": customization,
        "visual_proofs": proofs,
        "approvals": approvals,
        "audit_logs": audit_logs,
    }


@router.get(
    "/{customization_id}/evidence", response_model=DisputeEvidenceBundleResponse
)
@require_permission("CUSTOMIZATION:AUDIT_READ")
async def get_dispute_evidence(
    customization_id: int,
    request: Request,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Get dispute evidence bundle.
    """
    audit_service = CustomizationAuditService(db)
    evidence = await audit_service.generate_dispute_evidence_bundle(customization_id)

    if "error" in evidence:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail=evidence["error"]
        )

    return evidence
