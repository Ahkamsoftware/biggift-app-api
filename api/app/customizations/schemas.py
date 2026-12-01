"""
Customization API Schemas

Pydantic schemas for customization API requests and responses.
"""

from datetime import datetime
from decimal import Decimal
from typing import Optional
from pydantic import BaseModel, Field, validator
from app.customizations.enums import (
    ContentType,
    CustomizationStatus,
    ApprovalDecision,
    RejectionReason,
    ProofStatus,
)
from app.core.schemas import TaskResponse


# Request Schemas


class CustomizationDraftCreateRequest(BaseModel):
    """Request to create customization draft."""

    order_id: int = Field(..., description="Order ID")
    order_item_id: int = Field(..., description="Order item ID")
    branding_area_id: int = Field(..., description="Branding area ID")
    content_type: ContentType = Field(
        ..., description="Content type (LOGO, TEXT, BOTH)"
    )


class CustomizationDraftUpdateRequest(BaseModel):
    """Request to update customization draft."""

    logo_file_path: Optional[str] = Field(None, description="Logo file path")
    logo_file_name: Optional[str] = Field(None, description="Logo file name")
    logo_file_size_bytes: Optional[int] = Field(
        None, description="Logo file size in bytes"
    )
    logo_file_format: Optional[str] = Field(
        None, description="Logo file format (PNG, SVG, etc.)"
    )
    logo_file_hash: Optional[str] = Field(None, description="SHA-256 hash of logo file")
    text_content: Optional[str] = Field(None, description="Text content")
    text_font: Optional[str] = Field(None, description="Text font")
    text_color: Optional[str] = Field(None, description="Text color (hex format)")
    placement_data: Optional[dict] = Field(
        None, description="Placement data (x, y, rotation, scale)"
    )


class CustomizationSubmitRequest(BaseModel):
    """Request to submit customization for approval."""

    pass  # No additional fields needed


class CustomizationApprovalRequest(BaseModel):
    """Request to approve customization."""

    visual_proof_id: int = Field(..., description="Visual proof ID being approved")
    approval_notes: Optional[str] = Field(None, description="Optional approval notes")


class CustomizationRejectionRequest(BaseModel):
    """Request to reject customization."""

    visual_proof_id: int = Field(..., description="Visual proof ID being rejected")
    rejection_reason: RejectionReason = Field(..., description="Reason for rejection")
    rejection_notes: Optional[str] = Field(None, description="Detailed explanation")


# Response Schemas


class BrandingAreaCreate(BaseModel):
    """Request to create a branding area for a product."""

    product_id: int = Field(..., description="Product ID")
    area_identifier: str = Field(
        ...,
        min_length=1,
        max_length=100,
        description="Unique identifier (e.g., 'chest', 'back')",
    )
    area_display_name: str = Field(
        ...,
        min_length=1,
        max_length=255,
        description="Display name (e.g., 'Chest Logo')",
    )
    area_description: Optional[str] = Field(
        None, description="Customer-facing description"
    )
    allowed_content_type: ContentType = Field(..., description="Allowed content type")
    price_impact_type: str = Field(..., description="FIXED or PERCENTAGE")
    price_impact_value: Decimal = Field(
        default=Decimal("0.00"), description="Price impact amount"
    )
    max_width_cm: Optional[Decimal] = Field(None, description="Maximum width in cm")
    max_height_cm: Optional[Decimal] = Field(None, description="Maximum height in cm")
    allowed_file_formats: list = Field(
        default_factory=lambda: ["PNG", "SVG", "JPG"],
        description="Allowed file formats",
    )
    max_file_size_mb: int = Field(default=5, description="Maximum file size in MB")
    min_resolution_dpi: int = Field(
        default=300, description="Minimum resolution in DPI"
    )
    max_text_length: Optional[int] = Field(
        None, description="Maximum text length if text allowed"
    )
    allowed_fonts: Optional[list] = Field(None, description="Allowed fonts for text")
    placement_rules: Optional[dict] = Field(None, description="Placement rules JSON")
    
    # Visual Parameters (Optional for non-rendered areas)
    reference_image_id: Optional[int] = Field(None, description="Reference image ID for template")
    x_coordinate: Optional[int] = Field(None, description="X coordinate for placement")
    y_coordinate: Optional[int] = Field(None, description="Y coordinate for placement")
    width: Optional[int] = Field(None, description="Width for placement")
    height: Optional[int] = Field(None, description="Height for placement")
    
    is_active: bool = Field(default=True, description="Is active")


class BrandingAreaUpdate(BaseModel):
    """Request to update a branding area."""

    area_display_name: Optional[str] = Field(None, min_length=1, max_length=255)
    area_description: Optional[str] = None
    allowed_content_type: Optional[ContentType] = None
    price_impact_type: Optional[str] = None
    price_impact_value: Optional[Decimal] = None
    max_width_cm: Optional[Decimal] = None
    max_height_cm: Optional[Decimal] = None
    allowed_file_formats: Optional[list] = None
    max_file_size_mb: Optional[int] = None
    min_resolution_dpi: Optional[int] = None
    max_text_length: Optional[int] = None
    allowed_fonts: Optional[list] = None
    placement_rules: Optional[dict] = None
    reference_image_id: Optional[int] = None
    x_coordinate: Optional[int] = None
    y_coordinate: Optional[int] = None
    width: Optional[int] = None
    height: Optional[int] = None
    is_active: Optional[bool] = None


class BrandingAreaResponse(BaseModel):
    """Branding area details."""

    id: int
    area_identifier: str
    area_display_name: str
    area_description: Optional[str]
    allowed_content_type: ContentType
    price_impact_value: Decimal
    max_width_cm: Optional[Decimal]
    max_height_cm: Optional[Decimal]
    allowed_file_formats: list
    max_file_size_mb: int
    min_resolution_dpi: int
    max_text_length: Optional[int]
    allowed_fonts: Optional[list]
    reference_image_id: Optional[int]
    x_coordinate: Optional[int]
    y_coordinate: Optional[int]
    width: Optional[int]
    height: Optional[int]

    class Config:
        from_attributes = True


class VisualProofResponse(BaseModel):
    """Visual proof details."""

    id: int
    customization_id: int
    customization_version: int
    proof_file_path: str
    proof_file_name: str
    proof_hash: str
    status: ProofStatus
    generated_at: Optional[datetime]
    proof_url: Optional[str] = None  # Signed URL

    class Config:
        from_attributes = True


class CustomizationResponse(BaseModel):
    """Customization details."""

    id: int
    order_id: int
    order_item_id: int
    branding_area_id: int
    content_type: ContentType
    status: CustomizationStatus
    version: int
    calculated_price: Decimal
    logo_file_path: Optional[str]
    logo_file_name: Optional[str]
    text_content: Optional[str]
    text_font: Optional[str]
    text_color: Optional[str]
    placement_data: Optional[dict]
    created_at: datetime
    submitted_at: Optional[datetime]
    frozen_at: Optional[datetime]
    logo_url: Optional[str] = None  # Signed URL

    class Config:
        from_attributes = True


class CustomizationWithProofResponse(BaseModel):
    """Customization with visual proof (or task ID if in progress)."""

    customization: CustomizationResponse
    visual_proof: Optional[VisualProofResponse] = None
    task_id: Optional[str] = None
    branding_area: BrandingAreaResponse


class CustomizationApprovalResponse(BaseModel):
    """Approval/rejection record."""

    id: int
    customization_id: int
    decision: ApprovalDecision
    approved_by_user_id: int
    approver_role: str
    rejection_reason: Optional[RejectionReason]
    rejection_notes: Optional[str]
    approval_notes: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True


class CustomizationAuditLogResponse(BaseModel):
    """Audit log entry."""

    id: int
    event_type: str
    event_description: str
    actor_user_id: Optional[int]
    actor_role: Optional[str]
    old_status: Optional[CustomizationStatus]
    new_status: Optional[CustomizationStatus]
    created_at: datetime

    class Config:
        from_attributes = True


class CustomizationHistoryResponse(BaseModel):
    """Complete customization history."""

    customization: CustomizationResponse
    visual_proofs: list[VisualProofResponse]
    approvals: list[CustomizationApprovalResponse]
    audit_logs: list[CustomizationAuditLogResponse]


class DisputeEvidenceBundleResponse(BaseModel):
    """Dispute evidence bundle."""

    customization_id: int
    order_id: int
    customization_snapshot: dict
    visual_proofs: list[dict]
    approvals: list[dict]
    audit_trail: list[dict]


class SavedDesignCreateRequest(BaseModel):
    """Request to save a pre-order product design."""

    product_id: int = Field(..., description="Product ID")
    color_selection: Optional[str] = Field(None, description="Chosen color variant")
    customization_description: Optional[str] = Field(None, description="General design description")
    zones_data: dict = Field(..., description="Mapping of branding areas and their customizations")


class SavedDesignResponse(BaseModel):
    """Saved product design response."""

    id: int
    user_id: int
    product_id: int
    color_selection: Optional[str]
    customization_description: Optional[str]
    zones_data: dict
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class SavedDesignProductInfo(BaseModel):
    id: int
    name: str
    thumbnail_url: Optional[str]
    slug: str

    class Config:
        from_attributes = True

class SavedDesignListResponse(SavedDesignResponse):
    product: Optional[SavedDesignProductInfo]

    class Config:
        from_attributes = True

