from datetime import datetime
from typing import Optional, List
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from fastapi import HTTPException

from app.newsletter.models import NewsletterSubscriber


class NewsletterService:
    async def subscribe(
        self,
        db: AsyncSession,
        email: str,
        user_id: Optional[int] = None,
        source: str = "footer",
    ) -> NewsletterSubscriber:
        """
        Subscribe an email. Idempotent.
        """
        stmt = select(NewsletterSubscriber).where(NewsletterSubscriber.email == email)
        result = await db.execute(stmt)
        subscriber = result.scalar_one_or_none()

        if subscriber:
            if not subscriber.is_active:
                subscriber.is_active = True
                subscriber.unsubscribed_at = None
                subscriber.source = source  # Update source on re-subscribe? Maybe.
                if user_id and not subscriber.user_id:
                    subscriber.user_id = user_id
                db.add(subscriber)
                await db.commit()
                await db.refresh(subscriber)
            return subscriber

        # New subscriber
        subscriber = NewsletterSubscriber(
            email=email, user_id=user_id, source=source, is_active=True
        )
        db.add(subscriber)
        await db.commit()
        await db.refresh(subscriber)
        return subscriber

    async def unsubscribe(self, db: AsyncSession, email: str) -> bool:
        """
        Unsubscribe an email.
        """
        stmt = select(NewsletterSubscriber).where(NewsletterSubscriber.email == email)
        result = await db.execute(stmt)
        subscriber = result.scalar_one_or_none()

        if subscriber and subscriber.is_active:
            subscriber.is_active = False
            subscriber.unsubscribed_at = datetime.utcnow()
            db.add(subscriber)
            await db.commit()
            return True
        return False

    async def list_subscribers(
        self, db: AsyncSession, skip: int = 0, limit: int = 100
    ) -> List[NewsletterSubscriber]:
        """
        List all subscribers (Admin only usually).
        """
        stmt = select(NewsletterSubscriber).offset(skip).limit(limit)
        result = await db.execute(stmt)
        return list(result.scalars().all())


newsletter_service = NewsletterService()
