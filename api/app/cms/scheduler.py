"""
CMS Scheduler Service
Handles scheduled tasks for content publishing, media cleanup, and lead retention
"""

from datetime import datetime, timedelta
from typing import List
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.cms.models import Content, Media, Lead, ContentMedia
from app.cms.enums import ContentStatus, MediaStatus, LeadStatus
from app.cms.content_service import ContentService


class CMSScheduler:
    """
    Scheduled job handlers for CMS operations.
    """

    @staticmethod
    async def auto_publish_scheduled_content(db: AsyncSession) -> List[int]:
        """
        Auto-publish content that has reached its scheduled publish time.
        """
        now = datetime.utcnow()

        # Find content scheduled for publishing
        stmt = select(Content).where(
            Content.status == ContentStatus.REVIEW,
            Content.scheduled_publish_at <= now,
            Content.scheduled_publish_at.isnot(None),
        )
        result = await db.execute(stmt)
        scheduled_content = result.scalars().all()

        published_ids = []

        for content in scheduled_content:
            try:
                # Create version snapshot
                from app.users.models import User

                # Use system user for automated publishing
                stmt_user = select(User).where(User.email == "system@biggift.com")
                res_user = await db.execute(stmt_user)
                system_user = res_user.scalar_one_or_none()

                if not system_user:
                    continue

                # Publish content
                content.status = ContentStatus.PUBLISHED
                content.published_at = now
                content.published_by = system_user.id
                content.version += 1
                content.scheduled_publish_at = None

                # Create version snapshot
                await ContentService._create_version_snapshot(db, content, system_user)

                published_ids.append(content.id)

            except Exception as e:
                print(f"Error auto-publishing content {content.id}: {e}")
                continue

        await db.commit()
        return published_ids

    @staticmethod
    async def auto_unpublish_expired_content(db: AsyncSession) -> List[int]:
        """
        Auto-unpublish content that has reached its scheduled unpublish time.
        """
        now = datetime.utcnow()

        # Find content scheduled for unpublishing
        stmt = select(Content).where(
            Content.status == ContentStatus.PUBLISHED,
            Content.scheduled_unpublish_at <= now,
            Content.scheduled_unpublish_at.isnot(None),
            Content.is_always_active == False,
        )
        result = await db.execute(stmt)
        scheduled_content = result.scalars().all()

        unpublished_ids = []

        for content in scheduled_content:
            try:
                # Unpublish content
                content.status = ContentStatus.UNPUBLISHED
                content.unpublished_at = now
                content.unpublish_reason = "Scheduled expiry"
                content.scheduled_unpublish_at = None

                unpublished_ids.append(content.id)

            except Exception as e:
                print(f"Error auto-unpublishing content {content.id}: {e}")
                continue

        await db.commit()
        return unpublished_ids

    @staticmethod
    async def cleanup_unused_media(
        db: AsyncSession, days_unused: int = 90
    ) -> List[int]:
        """
        Mark media as DEPRECATED if unused for specified days.
        """
        cutoff_date = datetime.utcnow() - timedelta(days=days_unused)

        # Find media with no references and older than cutoff
        stmt = select(Media).where(
            Media.status == MediaStatus.ACTIVE,
            Media.created_at < cutoff_date,
            ~Media.id.in_(select(ContentMedia.media_id).distinct()),
        )
        result = await db.execute(stmt)
        unused_media = result.scalars().all()

        deprecated_ids = []

        for media in unused_media:
            try:
                media.status = MediaStatus.DEPRECATED
                deprecated_ids.append(media.id)
            except Exception as e:
                print(f"Error deprecating media {media.id}: {e}")
                continue

        await db.commit()
        return deprecated_ids

    @staticmethod
    async def cleanup_old_leads(
        db: AsyncSession, retention_days: int = 730
    ) -> List[int]:
        """
        Soft delete LOST leads older than retention period (GDPR compliance).
        """
        cutoff_date = datetime.utcnow() - timedelta(days=retention_days)

        # Find LOST leads older than retention period
        stmt = select(Lead).where(
            Lead.status == LeadStatus.LOST, Lead.created_at < cutoff_date
        )
        result = await db.execute(stmt)
        old_leads = result.scalars().all()

        deleted_ids = []

        for lead in old_leads:
            try:
                # Soft delete by anonymizing data
                lead.name = "DELETED"
                lead.email = f"deleted_{lead.id}@deleted.com"
                lead.phone = "0000000000"
                lead.company = None
                lead.designation = None
                lead.message = None
                lead.ip_address = None
                lead.user_agent = None
                lead.referrer = None
                lead.enrichment_data = None

                # Store deletion metadata
                if not lead.extra_metadata:
                    lead.extra_metadata = {}
                lead.extra_metadata["deleted_at"] = datetime.utcnow().isoformat()
                lead.extra_metadata["deletion_reason"] = "GDPR retention policy"

                deleted_ids.append(lead.id)

            except Exception as e:
                print(f"Error deleting lead {lead.id}: {e}")
                continue

        await db.commit()
        return deleted_ids

    @staticmethod
    async def get_scheduler_stats(db: AsyncSession) -> dict:
        """
        Get statistics for scheduler monitoring.
        """
        now = datetime.utcnow()
        from sqlalchemy import func

        async def _count_query(stmt):
            # Helper to execute count queries
            count_stmt = select(func.count()).select_from(stmt.subquery())
            res = await db.execute(count_stmt)
            return res.scalar() or 0

        stats = {
            "scheduled_publish_count": await _count_query(
                select(Content).where(
                    Content.status == ContentStatus.REVIEW,
                    Content.scheduled_publish_at.isnot(None),
                )
            ),
            "scheduled_unpublish_count": await _count_query(
                select(Content).where(
                    Content.status == ContentStatus.PUBLISHED,
                    Content.scheduled_unpublish_at.isnot(None),
                )
            ),
            "overdue_publish_count": await _count_query(
                select(Content).where(
                    Content.status == ContentStatus.REVIEW,
                    Content.scheduled_publish_at <= now,
                    Content.scheduled_publish_at.isnot(None),
                )
            ),
            "overdue_unpublish_count": await _count_query(
                select(Content).where(
                    Content.status == ContentStatus.PUBLISHED,
                    Content.scheduled_unpublish_at <= now,
                    Content.scheduled_unpublish_at.isnot(None),
                )
            ),
            "unused_media_count": await _count_query(
                select(Media).where(
                    Media.status == MediaStatus.ACTIVE,
                    Media.created_at < datetime.utcnow() - timedelta(days=90),
                    ~Media.id.in_(select(ContentMedia.media_id).distinct()),
                )
            ),
            "old_leads_count": await _count_query(
                select(Lead).where(
                    Lead.status == LeadStatus.LOST,
                    Lead.created_at < datetime.utcnow() - timedelta(days=730),
                )
            ),
        }

        return stats
