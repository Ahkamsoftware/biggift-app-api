"""
Bulk Employee Upload Schemas

Pydantic schemas for bulk employee upload operations including
request/response models, error tracking, and invite management.
"""

from pydantic import BaseModel, Field, EmailStr
from datetime import datetime
from typing import Optional


class BulkEmployeeRow(BaseModel):
    """Single row from CSV file"""

    email: EmailStr
    full_name: str = Field(..., min_length=2, max_length=200)
    phone_number: str | None = None
    department: str | None = Field(None, max_length=100)
    job_title: str | None = Field(None, max_length=100)
    employee_id: str | None = Field(None, max_length=50)
    manager_email: str | None = None  # Resolved to manager_id during processing


class BulkEmployeeError(BaseModel):
    """Error details for a single failed row"""

    row_number: int = Field(..., description="Row number in CSV (1-indexed)")
    email: str
    field: str | None = Field(None, description="Field that caused the error")
    message: str = Field(..., description="Human-readable error message")
    category: str = Field(
        ...,
        description="Error category: validation, duplicate, business_rule, system",
    )


class BulkEmployeeSuccess(BaseModel):
    """Success details for a single created employee"""

    row_number: int
    id: int = Field(..., description="Created user ID")
    email: str
    status: str = Field(..., description="User status after creation")


class BulkUploadResponse(BaseModel):
    """Response for bulk employee upload operation"""

    batch_id: str = Field(..., description="Unique batch identifier for tracking")
    total_rows: int = Field(..., description="Total rows in uploaded file")
    successful: int = Field(..., description="Number of employees successfully created")
    failed: int = Field(..., description="Number of rows that failed")
    skipped: int = Field(..., description="Number of rows skipped (duplicates)")
    processing_time_ms: int = Field(..., description="Processing time in milliseconds")

    # Detailed results
    created_employees: list[BulkEmployeeSuccess] = Field(
        default_factory=list, description="List of successfully created employees"
    )
    skipped_employees: list[dict] = Field(
        default_factory=list, description="List of skipped employees with reasons"
    )
    failed_employees: list[BulkEmployeeError] = Field(
        default_factory=list, description="List of failed employees with error details"
    )

    message: str | None = Field(
        None, description="Informational message about the upload status"
    )

    # Error report download link
    downloadable_report: str | None = Field(
        None, description="URL to download detailed error report"
    )

    class Config:
        json_schema_extra = {
            "example": {
                "batch_id": "batch_20260225_123456_7",
                "total_rows": 500,
                "successful": 480,
                "failed": 15,
                "skipped": 5,
                "processing_time_ms": 2340,
                "created_employees": [
                    {
                        "row_number": 1,
                        "id": 52,
                        "email": "john@company.com",
                        "status": "INVITE_SENT",
                    }
                ],
                "failed_employees": [
                    {
                        "row_number": 22,
                        "email": "invalid-email",
                        "field": "email",
                        "message": "Invalid email format",
                        "category": "validation",
                    }
                ],
                "downloadable_report": "/api/v1/bulk-reports/batch_20260225_123456_7",
            }
        }


class EmployeeInviteResponse(BaseModel):
    """Response after employee creation with invite"""

    id: int
    email: str
    full_name: str
    vendor_id: int
    status: str
    invite_sent_at: datetime
    invite_expires_at: datetime

    class Config:
        from_attributes = True


class SetupPasswordRequest(BaseModel):
    """Request to setup password via invite token"""

    token: str = Field(..., min_length=32, description="Invite token from email")
    password: str = Field(
        ...,
        min_length=8,
        description="New password (min 8 characters, must be strong)",
    )

    class Config:
        json_schema_extra = {
            "example": {
                "token": "a7b3c9d2-e5f6-4a1b-8c2d-9e3f4a5b6c7d",
                "password": "SecureP@ssw0rd!2026",
            }
        }


class SetupPasswordResponse(BaseModel):
    """Response after successful password setup"""

    message: str = "Password set successfully"
    user_id: int
    access_token: str
    refresh_token: str | None = None
    token_type: str = "bearer"

    class Config:
        json_schema_extra = {
            "example": {
                "message": "Password set successfully",
                "user_id": 52,
                "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
                "token_type": "bearer",
            }
        }


class BulkUploadBatchRead(BaseModel):
    """Schema for reading bulk upload batch history"""

    id: int
    batch_id: str
    vendor_id: int
    uploaded_by_id: int
    filename: str
    total_rows: int
    successful_count: int
    failed_count: int
    skipped_count: int
    status: str
    processing_time_ms: Optional[int] = None
    created_at: datetime
    completed_at: Optional[datetime] = None

    class Config:
        from_attributes = True
