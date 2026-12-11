from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.db import get_session
from app.core.schemas import SystemSettingResponse, SystemSettingUpdate
from app.core.settings_service import SettingsService
from app.rbac.dependencies import require_permission
from app.core.dependencies import get_current_user
from app.users.models import User

router = APIRouter(prefix="/settings", tags=["ADMIN - SETTINGS"])


@router.get("/", response_model=List[SystemSettingResponse])
@require_permission("SETTINGS:VIEW")
async def list_settings(
    group: Optional[str] = None,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    List all system settings, optionally filtered by group.
    """
    service = SettingsService(db)
    return await service.list_all_settings(group=group)


@router.patch("/{key}", response_model=SystemSettingResponse)
@require_permission("SETTINGS:EDIT")
async def update_setting(
    key: str,
    update_data: SystemSettingUpdate,
    request: Request,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Update a specific system setting.
    """
    service = SettingsService(db)
    setting = await service.update_setting(
        key=key,
        value=update_data.value,
        changed_by=current_user.id,
        ip_address=request.client.host if request.client else None,
        description=update_data.description,
    )
    if not setting:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Setting with key '{key}' not found",
        )

    # Global Audit Log
    from app.audit.service import audit_service
    from app.audit.enums import AuditAction, AuditEntity

    await audit_service.log_action(
        db,
        user_id=current_user.id,
        action=AuditAction.UPDATE,
        entity_type=AuditEntity.CONFIGURATION,
        entity_id=key,
        changes={"value": "REDACTED" if setting.is_secret else update_data.value},
        request=request,
    )

    return setting


@router.get("/groups/{group}", response_model=dict)
@require_permission("SETTINGS:VIEW")
async def get_group_values(
    group: str,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Get all setting values for a specific group as a key-value dictionary.
    """
    service = SettingsService(db)
    return await service.get_group_settings(group=group)
