import os
import shutil
import uuid
from typing import List
from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    UploadFile,
    File,
    BackgroundTasks,
    status,
)
from app.auth.dependencies import require_user_types
from sqlalchemy.ext.asyncio import AsyncSession
from pydantic import BaseModel
from app.core.db import get_session
from app.auth.dependencies import get_current_active_user
from app.users.models import User
from app.users.enums import UserType
from app.bulk_imports.models import BulkImport, BulkImportStatus
from app.bulk_imports.service import EmployeeBulkService
from app.core.db import AsyncSessionLocal

router = APIRouter(prefix="/bulk-imports", tags=["ADMIN - BULK IMPORTS"])


class BulkImportResponse(BaseModel):
    id: int
    resource_type: str
    status: BulkImportStatus
    total_rows: int
    processed_rows: int
    success_count: int
    error_count: int


@router.post(
    "/employees/upload",
    response_model=BulkImportResponse,
    status_code=status.HTTP_202_ACCEPTED,
    dependencies=[Depends(require_user_types("VENDOR_ADMIN", "ADMIN"))],
)
async def upload_employees_csv(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Upload a CSV file for bulk employee import.
    Only VENDOR_ADMIN or ADMIN can perform this.
    """
    if current_user.user_type not in [UserType.VENDOR_ADMIN, UserType.ADMIN]:
        raise HTTPException(status_code=403, detail="Insufficient permissions")

    # 1. Save file to temporary location
    os.makedirs("tmp/bulk_uploads", exist_ok=True)
    # Server-chosen name: the client's filename could collide with another upload.
    file_path = f"tmp/bulk_uploads/{current_user.id}_{uuid.uuid4().hex}.csv"
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    # 2. Create BulkImport record
    # For VENDOR_ADMIN, we use their own vendor_id. For ADMIN, they might need to specify it.
    # Assuming current_user has a vendor_id if they are VENDOR_ADMIN.
    vendor_id = getattr(current_user, "vendor_id", None)
    if not vendor_id:
        # For demo purposes, we'll try to get it from profile if not on User model
        from app.profiles.services import profile_service

        profile = await profile_service.get_profile(current_user, db)
        vendor_id = getattr(profile, "vendor_id", None)

    if not vendor_id:
        raise HTTPException(
            status_code=400, detail="User is not associated with a vendor"
        )

    bulk_import = BulkImport(
        vendor_id=vendor_id,
        actor_id=current_user.id,
        resource_type="EMPLOYEE",
        status=BulkImportStatus.PENDING,
        file_path=file_path,
    )
    db.add(bulk_import)
    await db.commit()
    await db.refresh(bulk_import)

    # 3. Trigger background task
    background_tasks.add_task(EmployeeBulkService.process_bulk_import, bulk_import.id)

    return bulk_import


@router.get("/{import_id}", response_model=BulkImportResponse)
async def get_import_status(
    import_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """Check status of a bulk import."""
    from sqlalchemy import select

    result = await db.execute(select(BulkImport).where(BulkImport.id == import_id))
    bulk_import = result.scalar_one_or_none()

    if not bulk_import:
        raise HTTPException(status_code=404, detail="Import not found")

    # Platform admins see every import; a client admin only their own company's.
    # Before this, any signed-in user could read any import (rows hold employee data).
    if current_user.user_type not in (UserType.SUPER_ADMIN, UserType.ADMIN):
        profile = current_user.profile if current_user.user_type == UserType.VENDOR_ADMIN else None
        if profile is None or profile.vendor_id != bulk_import.vendor_id:
            raise HTTPException(status_code=404, detail="Import not found")

    return bulk_import
