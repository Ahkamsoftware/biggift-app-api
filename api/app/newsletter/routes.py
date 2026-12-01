from typing import List
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_session
from app.auth.dependencies import get_optional_current_user, get_current_user
from app.users.models import User
from app.newsletter.service import newsletter_service
from app.newsletter.schemas import SubscriberCreate, SubscriberResponse

router = APIRouter(prefix="/newsletter", tags=["PUBLIC - CONTENT"])


@router.post(
    "/subscribe", response_model=SubscriberResponse, status_code=status.HTTP_201_CREATED
)
async def subscribe_newsletter(
    data: SubscriberCreate,
    db: AsyncSession = Depends(get_session),
    current_user: User | None = Depends(get_optional_current_user),
):
    """
    Public endpoint to subscribe to newsletter.
    """
    user_id = current_user.id if current_user else None
    return await newsletter_service.subscribe(db, data.email, user_id, data.source)


@router.post("/unsubscribe", status_code=status.HTTP_200_OK)
async def unsubscribe_newsletter(
    email: str = Query(...),
    db: AsyncSession = Depends(get_session),
):
    """
    Public endpoint to unsubscribe.
    """
    success = await newsletter_service.unsubscribe(db, email)
    if not success:
        return {"message": "Email not found or already unsubscribed"}
    return {"message": "Successfully unsubscribed"}


@router.get("/subscribers", response_model=List[SubscriberResponse])
async def list_subscribers(
    skip: int = 0,
    limit: int = 100,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_user),
):
    """
    Admin: List subscribers.
    """
    from app.rbac.services import PermissionResolver
    # Using NEWSLETTER_MANAGE as placeholder, will verify in next step
    from app.core.permissions import NEWSLETTER_MANAGE

    user_perms = await PermissionResolver.resolve_user_permissions(db, current_user)
    if not PermissionResolver.check_permission(
        current_user, user_perms, NEWSLETTER_MANAGE
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden: NEWSLETTER_MANAGE permission required",
        )

    return await newsletter_service.list_subscribers(db, skip, limit)
