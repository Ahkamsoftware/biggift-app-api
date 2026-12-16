from fastapi import APIRouter, Depends, Query, UploadFile, File, HTTPException, status
from fastapi.responses import StreamingResponse
import csv
import io
import uuid
from datetime import datetime
from decimal import Decimal
from sqlalchemy.ext.asyncio import AsyncSession
from typing import Optional

from app.core.db import get_session
from app.auth.dependencies import get_current_active_user, get_current_superuser
from app.rbac.dependencies import require_permission
from app.users.service import UserService
from app.users.enums import UserType, UserStatus
from app.auth.schemas import (
    UserResponse,
    AdminUserCreate,
    UserUpdate,
    VendorEmployeeCreate,
)
from app.core.pagination import PaginatedParams, PaginatedResponse
from app.users.models import User
from app.users.bulk_schemas import (
    BulkUploadResponse,
    EmployeeInviteResponse,
    SetupPasswordRequest,
    SetupPasswordResponse,
    BulkUploadBatchRead,
)
from app.users.bulk_service import BulkEmployeeService
from app.users.invite_service import InviteService
from app.core.security import get_password_hash, create_access_token
from app.core.celery_app import celery_app
from app.profiles.models import VendorProfile, EmployeeProfile
from app.profiles.schemas import EmployeeDetailedResponse
from app.vendors.models import Vendor
from app.core.email.config import email_config
from sqlalchemy import select

router = APIRouter(prefix="/users", tags=["ADMIN - USERS"])


@router.post(
    "",
    response_model=UserResponse,
    summary="Create sub-admin user",
    description="Create a new sub-admin user with limited platform access and RBAC permissions.",
)
async def create_admin(
    user_in: AdminUserCreate,
    current_user: User = Depends(get_current_superuser),
    db: AsyncSession = Depends(get_session),
):
    """Create a new sub-admin user."""
    # Same complexity rule as customer sign-up and password change.
    from app.auth.services import AuthService
    if not await AuthService(db).validate_password_complexity(user_in.password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password must be at least 8 characters and include upper and lower case letters, a number and a symbol.",
        )
    user = await UserService.create_admin_user(
        db=db, user_in=user_in, creator_id=current_user.id
    )

    # Audit Log
    from app.audit.service import audit_service
    from app.audit.enums import AuditAction, AuditEntity

    await audit_service.log_action(
        db,
        user_id=current_user.id,
        action=AuditAction.CREATE,
        entity_type=AuditEntity.USER,
        entity_id=str(user.id),
    )
    return user


@router.get(
    "",
    response_model=PaginatedResponse[UserResponse],
    summary="List all platform users",
    description="Retrieve paginated list of all users across the platform with filtering by type, status, and role.",
)
@require_permission("USER_VIEW_ALL")
async def list_users(
    params: PaginatedParams = Depends(),
    user_type: Optional[UserType] = Query(None),
    status: Optional[UserStatus] = Query(None),
    role_id: Optional[int] = Query(None),
    db: AsyncSession = Depends(get_session),
    current_user=Depends(get_current_active_user),
):
    """List all users with pagination and filtering."""
    return await UserService.list_users(
        db=db, params=params, user_type=user_type, user_status=status, role_id=role_id
    )


@router.get(
    "/employees/bulk/history",
    response_model=PaginatedResponse[BulkUploadBatchRead],
)
@require_permission("EMPLOYEE_VIEW")
async def list_bulk_upload_history(
    vendor_id: Optional[int] = Query(
        None, description="Required for Super Admin/Admin only"
    ),
    params: PaginatedParams = Depends(),
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_active_user),
):
    """
    Get history of bulk employee uploads for the vendor.

    **Permissions**: EMPLOYEE_VIEW
    """
    resolved_vendor_id = await _resolve_vendor_id_for_employee_creation(
        db, current_user, vendor_id
    )

    return await BulkEmployeeService.get_bulk_upload_history(
        db=db, vendor_id=resolved_vendor_id, params=params
    )


@router.get("/employees", response_model=PaginatedResponse[UserResponse])
@require_permission("EMPLOYEE_VIEW")  # without it any signed-in user (employees too) could list a client's staff
async def list_vendor_employees(
    vendor_id: Optional[int] = Query(
        None, description="Required for Super Admin/Admin only"
    ),
    params: PaginatedParams = Depends(),
    status: Optional[UserStatus] = Query(None),
    min_points_spent: Optional[Decimal] = Query(None),
    last_activity_before: Optional[datetime] = Query(None),
    last_activity_after: Optional[datetime] = Query(None),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    List vendor employees with pagination.

    - Super Admin/Admin: Must provide vendor_id query parameter
    - Vendor Admin: Uses own vendor_id from profile
    - Vendor Employee: Uses own vendor_id from profile
    """
    # Resolve vendor_id based on user type
    resolved_vendor_id = await _resolve_vendor_id_for_employee_creation(
        db, current_user, vendor_id
    )

    return await UserService.list_vendor_employees(
        db=db,
        vendor_id=resolved_vendor_id,
        params=params,
        user_status=status,
        min_points_spent=min_points_spent,
        last_activity_before=last_activity_before,
        last_activity_after=last_activity_after,
    )


@router.get("/template")
async def get_employee_import_template(current_user: User = Depends(get_current_active_user)):
    """Download CSV template for bulk employee upload."""
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(
        [
            "full_name",
            "email",
            "employee_id",
            "department",
            "designation",
            "manager_email",
        ]
    )

    # Optional: add a sample row
    writer.writerow(
        [
            "John Doe",
            "john@example.com",
            "EMP001",
            "Engineering",
            "Software Development",
            "manager@example.com",
        ]
    )

    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={
            "Content-Disposition": "attachment; filename=employee_import_template.csv"
        },
    )


@router.get("/export")
@require_permission("EMPLOYEE_VIEW")  # employees could otherwise download every colleague's email
async def export_employees(
    vendor_id: Optional[int] = Query(
        None, description="Required for Super Admin/Admin only"
    ),
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_active_user),
):
    """
    Export all employees of the current vendor as CSV.
    Supports Super Admin context if vendor_id is provided.
    """
    # Resolve vendor_id using centralized helper
    resolved_vendor_id = await _resolve_vendor_id_for_employee_creation(
        db, current_user, vendor_id
    )

    employees_with_profiles = await UserService.get_all_vendor_employees_with_profiles(
        db, resolved_vendor_id
    )

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(
        ["ID", "Full Name", "Email", "Employee ID", "Department", "Job Title", "Status"]
    )

    for emp, profile in employees_with_profiles:
        writer.writerow(
            [
                emp.id,
                profile.full_name,
                emp.email,
                profile.employee_id or "",
                profile.department or "",
                profile.job_title or "",
                emp.status.value,
            ]
        )

    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={
            "Content-Disposition": f"attachment; filename=employees_export_{vendor_id}.csv"
        },
    )


@router.get("/{user_id}", response_model=UserResponse)
@require_permission("USER_VIEW")
async def get_user(
    user_id: int,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_active_user),
):
    """Get user by ID."""
    user = await UserService.get_user_by_id(db=db, user_id=user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.patch("/{user_id}", response_model=UserResponse)
async def update_user(
    user_id: int,
    user_in: UserUpdate,
    current_user: User = Depends(get_current_superuser),
    db: AsyncSession = Depends(get_session),
):
    """Update a user."""
    if user_id == current_user.id and user_in.status is not None and getattr(user_in.status, "value", user_in.status) != "ACTIVE":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="You cannot deactivate your own account.")
    user = await UserService.update_user(
        db=db, user_id=user_id, user_in=user_in, updater_id=current_user.id
    )

    # Audit Log
    from app.audit.service import audit_service
    from app.audit.enums import AuditAction, AuditEntity

    await audit_service.log_action(
        db,
        user_id=current_user.id,
        action=AuditAction.UPDATE,
        entity_type=AuditEntity.USER,
        entity_id=str(user_id),
        changes=user_in.model_dump(exclude_unset=True),
    )
    return user


@router.delete("/{user_id}")
async def delete_user(
    user_id: int,
    current_user: User = Depends(get_current_superuser),
    db: AsyncSession = Depends(get_session),
):
    """Soft delete a user."""
    if user_id == current_user.id:
        # Deleting yourself locks the account out immediately (and may remove the last super admin).
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="You cannot delete your own account.")
    await UserService.delete_user(db=db, user_id=user_id)

    # Audit Log
    from app.audit.service import audit_service
    from app.audit.enums import AuditAction, AuditEntity

    await audit_service.log_action(
        db,
        user_id=current_user.id,
        action=AuditAction.DELETE,
        entity_type=AuditEntity.USER,
        entity_id=str(user_id),
    )

    return {"message": "User deleted successfully"}


async def _resolve_vendor_id_for_employee_creation(
    db: AsyncSession,
    current_user: User,
    vendor_id_param: Optional[int] = None,
) -> int:
    """
    Resolve vendor_id based on user type and context.

    Rules:
    - SUPER_ADMIN/ADMIN: MUST provide vendor_id as query parameter
    - VENDOR_ADMIN: Extract from VendorProfile.vendor_id (JWT context)
    - VENDOR_EMPLOYEE: Extract from EmployeeProfile.vendor_id (JWT context)

    Security: Query parameter vendor_id is IGNORED for VENDOR_ADMIN/VENDOR_EMPLOYEE
    to prevent privilege escalation.
    """
    if current_user.user_type in [UserType.SUPER_ADMIN, UserType.ADMIN]:
        # Super Admin/Sub Admin MUST provide vendor_id
        if not vendor_id_param:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="vendor_id is required for Super Admin/Admin users",
            )
        return vendor_id_param

    elif current_user.user_type == UserType.VENDOR_ADMIN:
        # Extract from VendorProfile
        result = await db.execute(
            select(VendorProfile.vendor_id).where(
                VendorProfile.user_id == current_user.id
            )
        )
        vendor_profile = result.scalar_one_or_none()
        if not vendor_profile:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Vendor profile not found for current user",
            )
        return vendor_profile

    elif current_user.user_type == UserType.VENDOR_EMPLOYEE:
        # Extract from EmployeeProfile
        result = await db.execute(
            select(EmployeeProfile.vendor_id).where(
                EmployeeProfile.user_id == current_user.id
            )
        )
        employee_profile = result.scalar_one_or_none()
        if not employee_profile:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Employee profile not found for current user",
            )
        return employee_profile

    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User type not authorized to create employees",
        )


@router.post("/employees", response_model=UserResponse)
@require_permission("EMPLOYEE_MANAGE")
async def create_vendor_employee(
    user_in: VendorEmployeeCreate,
    vendor_id: Optional[int] = Query(
        None, description="Required for Super Admin/Admin only"
    ),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """Create a vendor employee with invite email."""
    # Resolve vendor_id based on user type
    resolved_vendor_id = await _resolve_vendor_id_for_employee_creation(
        db, current_user, vendor_id
    )

    # Override vendor_id in user_in
    user_in.vendor_id = resolved_vendor_id

    # Get vendor info for email
    from app.vendors.models import Vendor

    vendor_result = await db.execute(
        select(Vendor).where(Vendor.id == resolved_vendor_id)
    )
    vendor = vendor_result.scalar_one_or_none()
    vendor_name = vendor.company_name if vendor else "Your Company"

    # Create employee
    user = await UserService.create_vendor_employee(db=db, user_in=user_in)

    # Determine test recipient (use configured test recipient if send_test_mail is True)
    test_recipient = (
        email_config.EMAIL_TEST_RECIPIENT if user_in.send_test_mail else None
    )

    from app.core.email.service import email_service
    email_status = "not_sent"

    # Send generated credentials email if password was auto-generated
    if hasattr(user, 'temp_password') and user.temp_password:
        email_result = await email_service.send_generated_credentials(
            employee_email=user.email,
            employee_name=user_in.full_name,
            vendor_name=vendor_name,
            password=user.temp_password,
            test_mode=user_in.send_test_mail,
            test_recipient=test_recipient,
        )
        email_status = email_result.status.value

    # Audit Log
    from app.audit.service import audit_service
    from app.audit.enums import AuditAction, AuditEntity

    await audit_service.log_action(
        db,
        user_id=current_user.id,
        action=AuditAction.CREATE,
        entity_type=AuditEntity.VENDOR,
        entity_id=str(user.id),
        changes={
            "email": user.email,
            "vendor_id": resolved_vendor_id,
            "email_status": email_status,
            "test_mode": user_in.send_test_mail,
        },
    )
    return user


@router.post("/employees/bulk", response_model=BulkUploadResponse)
@require_permission("EMPLOYEE_MANAGE")
async def bulk_upload_employees(
    file: UploadFile = File(..., description="CSV file with employee data"),
    vendor_id: Optional[int] = Query(
        None, description="Required for Super Admin/Admin only"
    ),
    send_test_mail: bool = Query(
        False,
        description="If True, sends only ONE preview email to test recipient (not to all employees)",
    ),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """Bulk upload employees from CSV file."""
    # Capture user_id before any async operations that might expire the session
    user_id = current_user.id

    # Resolve vendor_id based on user type
    resolved_vendor_id = await _resolve_vendor_id_for_employee_creation(
        db, current_user, vendor_id
    )

    # Get vendor info
    from app.vendors.models import Vendor

    vendor_result = await db.execute(
        select(Vendor).where(Vendor.id == resolved_vendor_id)
    )
    vendor = vendor_result.scalar_one_or_none()
    if not vendor:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Client not found")
    vendor_name = vendor.company_name

    # Only CSV is parsed below; anything else used to be decoded as text (or crash with a 500).
    if not (file.filename or "").lower().endswith(".csv"):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST,
                            detail="Upload a .csv file (download the template from /admin/users/template).")
    content = await file.read()
    try:
        decoded_content = content.decode("utf-8-sig")  # -sig: tolerate Excel's BOM
    except UnicodeDecodeError:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="CSV file must be UTF-8 encoded.")

    # Simple row count (approx)
    row_count = decoded_content.count("\n")

    # CRITICAL: If > 500 rows, background it
    if row_count > 500:
        batch_id = f"batch_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}_{uuid.uuid4().hex[:8]}"

        # Create initial batch record
        from app.users.models import BulkUploadBatch

        batch_record = BulkUploadBatch(
            batch_id=batch_id,
            vendor_id=resolved_vendor_id,
            uploaded_by_id=user_id,
            filename=file.filename or "bulk_upload.csv",
            status="pending",
        )
        db.add(batch_record)
        await db.commit()

        # Trigger Celery Task via string name for better linter resolution
        celery_app.send_task(
            "process_bulk_upload_task",
            kwargs={
                "batch_id": batch_id,
                "content": decoded_content,
                "vendor_id": resolved_vendor_id,
                "vendor_name": vendor_name,
                "uploaded_by_user_id": user_id,
                "send_test_mail": send_test_mail,
                "test_recipient_email": (
                    email_config.EMAIL_TEST_RECIPIENT if send_test_mail else None
                ),
            },
        )

        return BulkUploadResponse(
            batch_id=batch_id,
            total_rows=row_count,
            successful=0,
            failed=0,
            skipped=0,
            processing_time_ms=0,
            created_employees=[],
            skipped_employees=[],
            failed_employees=[],
            message="Large file detected (>500 rows). Processing in background. Please check history for status.",
            downloadable_report=None,
        )

    # Otherwise process synchronously
    result = await BulkEmployeeService.run_bulk_upload(
        db=db,
        batch_id=f"batch_{uuid.uuid4().hex[:8]}",
        content=decoded_content,
        vendor_id=resolved_vendor_id,
        vendor_name=vendor_name,
        uploaded_by_user_id=user_id,
        send_test_mail=send_test_mail,
        test_recipient_email=(
            email_config.EMAIL_TEST_RECIPIENT if send_test_mail else None
        ),
    )

    # Audit Log
    from app.audit.service import audit_service
    from app.audit.enums import AuditAction, AuditEntity

    await audit_service.log_action(
        db,
        user_id=user_id,
        action=AuditAction.CREATE,
        entity_type=AuditEntity.VENDOR,
        entity_id=str(resolved_vendor_id),
        changes={
            "batch_id": result.batch_id,
            "total_rows": result.total_rows,
            "successful": result.successful,
            "failed": result.failed,
            "test_mode": send_test_mail,
            "processing_mode": "synchronous",
        },
    )

    return result






@router.get("/employees/{employee_id}", response_model=EmployeeDetailedResponse)
@require_permission("EMPLOYEE_VIEW")
async def get_employee_detail_view(
    employee_id: int,
    vendor_id: Optional[int] = Query(
        None, description="Required for Super Admin/Admin only"
    ),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Get consolidated employee detail view.

    **Permissions**: EMPLOYEE_VIEW

    Returns detailed profile, current wallet balance, and recent order history.
    """
    resolved_vendor_id = await _resolve_vendor_id_for_employee_creation(
        db, current_user, vendor_id
    )

    detail = await UserService.get_employee_detail(
        db=db, employee_id=employee_id, vendor_id=resolved_vendor_id
    )

    if not detail:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Employee not found or does not belong to your vendor",
        )

    return detail


@router.post("/employees/setup-password", response_model=SetupPasswordResponse)
async def setup_password_via_invite(
    request: SetupPasswordRequest,
    db: AsyncSession = Depends(get_session),
):
    """
    Setup password for employee account via invite token.

    Public endpoint - no authentication required.
    Token is single-use and expires after 72 hours.
    """
    # Validate and consume invite token
    invite = await InviteService.validate_token(db, request.token)

    # Hash password and activate account
    password_hash = get_password_hash(request.password)
    user = await InviteService.activate_employee(db, invite.employee_id, password_hash)

    # Mark token as used
    await InviteService.consume_token(db, invite)

    # Generate JWT access token
    access_token = create_access_token(
        user_id=user.id,
        email=user.email,
        user_type=user.user_type.value,
        permissions_version=user.permissions_version,
    )

    return SetupPasswordResponse(
        message="Password set successfully",
        user_id=user.id,
        access_token=access_token,
        token_type="bearer",
    )


@router.post(
    "/employees/{employee_id}/resend-invite", response_model=EmployeeInviteResponse
)
@require_permission("EMPLOYEE_MANAGE")
async def resend_employee_invite(
    employee_id: int,
    vendor_id: Optional[int] = Query(
        None, description="Required for Super Admin/Admin only"
    ),
    send_test_mail: bool = Query(
        False, description="If True, sends invite email to current user for testing"
    ),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Resend invite email to an employee.

    - Super Admin/Admin: Must provide vendor_id query parameter
    - Vendor Admin: Uses own vendor_id from profile
    - Vendor Employee: Uses own vendor_id from profile (if they have permission)

    send_test_mail flag:
    - If True: Sends email to current user (for testing)
    - If False: Sends email to employee
    """
    # Resolve vendor_id
    resolved_vendor_id = await _resolve_vendor_id_for_employee_creation(
        db, current_user, vendor_id
    )

    # Verify employee belongs to vendor (security check)
    # 🔧 FIX: Eager load user relationship to prevent N+1 query
    from sqlalchemy.orm import selectinload

    result = await db.execute(
        select(EmployeeProfile)
        .where(
            EmployeeProfile.user_id == employee_id,
            EmployeeProfile.vendor_id == resolved_vendor_id,
        )
        .options(selectinload(EmployeeProfile.user))  # Eager load user for email access
    )
    employee_profile = result.scalar_one_or_none()

    if not employee_profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Employee not found or does not belong to your vendor",
        )

    # Get vendor info
    vendor_result = await db.execute(
        select(Vendor).where(Vendor.id == resolved_vendor_id)
    )
    vendor = vendor_result.scalar_one_or_none()
    vendor_name = vendor.company_name if vendor else "Your Company"

    # Resend invite
    invite = await InviteService.resend_invite(db, employee_id)

    # Determine test recipient (use configured test recipient if send_test_mail is True)
    test_recipient = email_config.EMAIL_TEST_RECIPIENT if send_test_mail else None

    # Send email
    email_result = await InviteService.send_invite_email(
        db=db,
        employee_email=employee_profile.user.email,
        employee_name=employee_profile.full_name,
        employee_user_id=employee_id,
        invite_token=invite.plain_token,  # type: ignore
        vendor_id=resolved_vendor_id,
        vendor_name=vendor_name,
        send_test_mail=send_test_mail,
        test_recipient_email=test_recipient,
    )

    # Audit Log
    from app.audit.service import audit_service
    from app.audit.enums import AuditAction, AuditEntity

    await audit_service.log_action(
        db,
        user_id=current_user.id,
        action=AuditAction.UPDATE,
        entity_type=AuditEntity.VENDOR,
        entity_id=str(employee_id),
        changes={
            "action": "resend_invite",
            "email_status": email_result["status"],
            "test_mode": send_test_mail,
        },
    )

    return EmployeeInviteResponse(
        id=employee_id,
        email=employee_profile.user.email,
        full_name=employee_profile.full_name,
        vendor_id=resolved_vendor_id,
        status=UserStatus.INVITE_SENT.value,
        invite_sent_at=invite.created_at,
        invite_expires_at=invite.expires_at,
    )




