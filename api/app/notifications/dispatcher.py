from typing import Any, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from app.notifications.models import Event
from app.notifications.enums import EventStatus
from app.notifications.utils import generate_event_id


class EventDispatcher:
    """
    Service to dispatch events to the Outbox.
    MUST be used within an active database transaction.
    """

    @staticmethod
    async def publish(
        session: AsyncSession,
        event_type: str,
        source_module: str,
        payload: dict[str, Any],
        vendor_id: Optional[int] = None,
        actor_id: Optional[int] = None,
        actor_type: str = "USER",
    ) -> Event:
        """
        Persist an event to the outbox.
        Does NOT commit the session (Atomicity requirement).
        """
        event = Event(
            id=generate_event_id(),
            event_type=event_type,
            source_module=source_module,
            vendor_id=vendor_id,
            actor_id=actor_id,
            actor_type=actor_type,
            payload=payload,
            status=EventStatus.PENDING,
        )

        session.add(event)
        # We flush to ensure ID is generated and constraints checked,
        # but Commit is responsibility of caller.
        await session.flush()
        return event
