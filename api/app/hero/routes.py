"""Admin endpoints for the home hero section (mounted under /admin)."""

from fastapi import APIRouter, Depends, File, Request, UploadFile
from sqlalchemy.ext.asyncio import AsyncSession

from app.audit.enums import AuditAction, AuditEntity
from app.audit.service import AuditService
from app.auth.dependencies import get_current_user, require_user_types
from app.core import permissions
from app.core.db import get_session
from app.core.transaction import transactional
from app.hero.images import upload_hero_image
from app.hero.schemas import (
    Access,
    AdminHeroResponse,
    DraftIn,
    PreviewIn,
    RevisionIn,
    RevisionSummary,
)
from app.hero.service import HeroService, dump, publish_problems, season_slides, warnings_for
from app.rbac.dependencies import PermissionChecker
from app.rbac.services import PermissionResolver
from app.users.enums import UserType

router = APIRouter(prefix="/hero", tags=["Admin Hero Section"])

can_read = Depends(PermissionChecker(permissions.HERO_READ))
can_update = Depends(PermissionChecker(permissions.HERO_UPDATE))
can_publish = Depends(PermissionChecker(permissions.HERO_PUBLISH))


@router.get("/access", response_model=Access)
async def my_access(
    db: AsyncSession = Depends(get_session),
    user=Depends(require_user_types(UserType.SUPER_ADMIN.value, UserType.ADMIN.value)),
):
    """What the signed-in admin may do, so the page can hide what they can't."""
    held = await PermissionResolver.resolve_user_permissions(db, user)
    has = lambda code: PermissionResolver.check_permission(user, held, code)
    return Access(
        read=has(permissions.HERO_READ),
        update=has(permissions.HERO_UPDATE),
        publish=has(permissions.HERO_PUBLISH),
    )


@router.get("", response_model=AdminHeroResponse, dependencies=[can_read])
async def get_hero(db: AsyncSession = Depends(get_session)):
    async with transactional(db):
        row = await HeroService.get_config(db)
    return HeroService.admin_view(row)


@router.put("/draft", response_model=AdminHeroResponse, dependencies=[can_update])
async def save_draft(data: DraftIn, db: AsyncSession = Depends(get_session), user=Depends(get_current_user)):
    async with transactional(db):
        row = await HeroService.save_draft(db, data.document, data.revision, user.id)
    await db.refresh(row)
    return HeroService.admin_view(row)


async def _audit(db, user, request, event: str) -> None:
    await AuditService.log_action(
        db, user.id, AuditAction.UPDATE, AuditEntity.CONFIGURATION,
        entity_id="hero_section", changes={"event": event}, request=request, user_email=user.email,
    )


@router.post("/publish", response_model=AdminHeroResponse, dependencies=[can_publish])
async def publish(data: RevisionIn, request: Request, db: AsyncSession = Depends(get_session), user=Depends(get_current_user)):
    async with transactional(db):
        row = await HeroService.publish(db, data.revision, user.id)
        await _audit(db, user, request, "publish")
    await db.refresh(row)
    return HeroService.admin_view(row)


@router.post("/discard", response_model=AdminHeroResponse, dependencies=[can_update])
async def discard(data: RevisionIn, db: AsyncSession = Depends(get_session), user=Depends(get_current_user)):
    async with transactional(db):
        row = await HeroService.discard(db, data.revision, user.id)
    await db.refresh(row)
    return HeroService.admin_view(row)


@router.get("/revisions", response_model=list[RevisionSummary], dependencies=[can_read])
async def list_revisions(db: AsyncSession = Depends(get_session)):
    return await HeroService.history(db)


@router.post("/revisions/{snapshot_id}/restore", response_model=AdminHeroResponse, dependencies=[can_update])
async def restore(snapshot_id: int, data: RevisionIn, request: Request, db: AsyncSession = Depends(get_session), user=Depends(get_current_user)):
    async with transactional(db):
        row = await HeroService.restore(db, snapshot_id, data.revision, user.id)
        await _audit(db, user, request, f"restore {snapshot_id}")
    await db.refresh(row)
    return HeroService.admin_view(row)


@router.post("/preview", dependencies=[can_read])
async def preview_date(data: PreviewIn):
    """Which slides a draft would show on a given day."""
    document = dump(data.document)
    return {
        "slides": season_slides(document, data.on),
        "problems": publish_problems(document, data.on),
        "warnings": warnings_for(document, data.on),
    }


@router.post("/images", status_code=201, dependencies=[can_update])
async def upload_image(file: UploadFile = File(...)):
    return {"url": await upload_hero_image(file)}
