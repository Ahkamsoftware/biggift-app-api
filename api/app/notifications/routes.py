from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update, and_
from datetime import datetime
from typing import List

from app.core.db import get_session
from app.auth.dependencies import get_current_active_user
from app.users.models import User
from app.notifications.models import NotificationLog
from app.notifications.schemas import (
    NotificationRead,
    NotificationMarkRead,
    ProviderWebhookPayload,
)
from app.notifications.enums import NotificationChannel, NotificationStatus

router = APIRouter(prefix="/notifications", tags=["CUSTOMER - NOTIFICATIONS"])


@router.post("/webhooks/delivery", status_code=status.HTTP_200_OK)
async def provider_delivery_webhook(
    payload: ProviderWebhookPayload, db: AsyncSession = Depends(get_session)
):
    """
    Webhook endpoint for email providers (e.g. SendGrid, SMTP providers)
    to report delivery status.
    """
    new_status = NotificationStatus.SENT
    if payload.event in ("bounce", "failed", "dropped"):
        new_status = NotificationStatus.FAILED
    elif payload.event in ("delivered", "opened", "clicked"):
        new_status = NotificationStatus.SENT

    await db.execute(
        update(NotificationLog)
        .where(NotificationLog.provider_message_id == payload.provider_message_id)
        .values(
            status=new_status,
            error_message=(
                payload.reason if new_status == NotificationStatus.FAILED else None
            ),
        )
    )
    await db.commit()
    return {"received": True}


@router.get("", response_model=List[NotificationRead])
async def get_my_notifications(
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_active_user),
    unread_only: bool = False,
):
    """
    Fetch notifications for the current user.
    """
    query = select(NotificationLog).where(
        and_(
            NotificationLog.user_id == current_user.id,
            NotificationLog.channel == NotificationChannel.IN_APP,
        )
    )

    if unread_only:
        query = query.where(NotificationLog.is_read == False)

    query = query.order_by(NotificationLog.created_at.desc())

    result = await db.execute(query)
    return result.scalars().all()


@router.post("/read", status_code=status.HTTP_204_NO_CONTENT)
async def mark_notifications_as_read(
    payload: NotificationMarkRead,
    db: AsyncSession = Depends(get_session),
    current_user: User = Depends(get_current_active_user),
):
    """
    Mark multiple notifications as read.
    """
    await db.execute(
        update(NotificationLog)
        .where(
            and_(
                NotificationLog.id.in_(payload.notification_ids),
                NotificationLog.user_id == current_user.id,
            )
        )
        .values(is_read=True, read_at=datetime.utcnow())
    )
    await db.commit()


from fastapi import WebSocket, WebSocketDisconnect, Query
from app.auth.dependencies import get_current_user_from_token
from app.notifications.websockets import manager


@router.websocket("/ws")
async def websocket_notifications(
    websocket: WebSocket,
    token: str = Query(...),
):
    """
    WebSocket endpoint for real-time notifications.
    Clients should connect using: ws://host/notifications/ws?token=<jwt_token>
    """
    user_id = None
    try:
        # Validate JWT token and extract user_id
        payload = await get_current_user_from_token(token)
        user_id = payload.get("user_id")
        if not user_id:
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
            return

        await manager.connect(websocket, user_id)

        # Keep connection open and listen for pings/messages if needed
        while True:
            # We don't really expect client messages, but we need to await receive to keep connection open
            # and detect disconnects
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_text("pong")

    except WebSocketDisconnect:
        if user_id:
            manager.disconnect(websocket, user_id)
    except HTTPException:
        # Invalid token
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
    except Exception as e:
        if user_id:
            manager.disconnect(websocket, user_id)
        await websocket.close(code=status.WS_1011_INTERNAL_ERROR)
