"""
Content Service
Core business logic for CMS content management
"""

from typing import Optional, List, Dict, Any
from datetime import datetime
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import and_, or_, select
from app.core.pagination import PaginatedParams, paginate_query

from app.cms.models import Content, ContentVersion, ContentVisibility
from app.cms.enums import ContentStatus, ContentType
from app.cms.state_machine import ContentStateMachine, ContentLifecycleValidator
from app.users.models import User


class ContentService:
    """
    Service for managing content lifecycle and operations.
    """

    @staticmethod
    async def create_draft(
        db: AsyncSession,
        content_type: ContentType,
        title: str,
        slug: str,
        user: User,
        **kwargs,
    ) -> Content:
        """
        Create a new content draft.

        Args:
            db: Database session
            content_type: Type of content
            title: Content title
            slug: URL slug
            user: User creating content
            **kwargs: Additional content fields

        Returns:
            Created Content instance

        Raises:
            ValueError: If slug already exists
        """
        # Check slug uniqueness
        stmt = select(Content).where(Content.slug == slug)
        result = await db.execute(stmt)
        existing = result.scalar_one_or_none()
        if existing:
            raise ValueError(f"Slug '{slug}' already exists")

        # Create content
        content = Content(
            content_type=content_type,
            title=title,
            slug=slug,
            status=ContentStatus.DRAFT,
            created_by=user.id,
            updated_by=user.id,
            sections=kwargs.get("sections", []),
            **kwargs,
        )

        db.add(content)
        await db.commit()
        await db.refresh(content)

        return content

    @staticmethod
    async def update_draft(
        db: AsyncSession, content: Content, user: User, /, **updates
    ) -> Content:
        """
        Update content draft.

        Args:
            db: Database session
            content: Content to update
            user: User updating content
            **updates: Fields to update. db/content/user are positional-only because
                "content" is also an updatable field (the page body).

        Returns:
            Updated Content instance

        Raises:
            ValueError: If content is not in DRAFT or UNPUBLISHED state
        """
        if content.status not in [ContentStatus.DRAFT, ContentStatus.UNPUBLISHED]:
            raise ValueError(
                f"Cannot update content in {content.status} state. "
                "Unpublish first to make changes."
            )

        # Update fields
        for key, value in updates.items():
            if hasattr(content, key):
                setattr(content, key, value)

        if "sections" in updates:
            content.sections = updates["sections"]

        content.updated_by = user.id

        await db.commit()
        await db.refresh(content)

        return content

    @staticmethod
    async def submit_for_review(
        db: AsyncSession, content: Content, user: User
    ) -> Content:
        """
        Submit content for review.

        Args:
            db: Database session
            content: Content to submit
            user: User submitting content

        Returns:
            Updated Content instance

        Raises:
            ValueError: If transition is invalid or validation fails
        """
        # Validate state transition
        ContentStateMachine.validate_transition(content.status, ContentStatus.REVIEW)

        # Validate content completeness
        content_data = {
            "title": content.title,
            "slug": content.slug,
            "content": content.content,
            "meta_title": content.meta_title,
            "meta_description": content.meta_description,
        }
        is_valid, error = ContentLifecycleValidator.validate_for_transition(
            content_data, ContentStatus.REVIEW
        )
        if not is_valid:
            raise ValueError(f"Content validation failed: {error}")

        # Validate SEO fields
        is_valid, error = ContentLifecycleValidator.validate_seo_fields(content_data)
        if not is_valid:
            raise ValueError(f"SEO validation failed: {error}")

        # Update status
        content.status = ContentStatus.REVIEW
        content.updated_by = user.id

        await db.commit()
        await db.refresh(content)

        return content

    @staticmethod
    async def approve_content(
        db: AsyncSession, content: Content, reviewer: User, notes: Optional[str] = None
    ) -> Content:
        """
        Approve content (moves to PUBLISHED queue).

        Args:
            db: Database session
            content: Content to approve
            reviewer: User approving content
            notes: Optional review notes

        Returns:
            Updated Content instance

        Raises:
            ValueError: If transition is invalid
        """
        # Validate state transition
        ContentStateMachine.validate_transition(content.status, ContentStatus.PUBLISHED)

        # Update review metadata
        content.reviewed_by = reviewer.id
        content.review_notes = notes
        content.updated_by = reviewer.id

        await db.commit()
        await db.refresh(content)

        return content

    @staticmethod
    async def reject_content(
        db: AsyncSession, content: Content, reviewer: User, reason: str
    ) -> Content:
        """
        Reject content (returns to DRAFT).

        Args:
            db: Database session
            content: Content to reject
            reviewer: User rejecting content
            reason: Rejection reason

        Returns:
            Updated Content instance

        Raises:
            ValueError: If transition is invalid or reason not provided
        """
        if not reason or not reason.strip():
            raise ValueError("Rejection reason is required")

        # Validate state transition
        ContentStateMachine.validate_transition(content.status, ContentStatus.DRAFT)

        # Update status and metadata
        content.status = ContentStatus.DRAFT
        content.reviewed_by = reviewer.id
        content.rejection_reason = reason
        content.updated_by = reviewer.id

        await db.commit()
        await db.refresh(content)

        return content

    @staticmethod
    async def publish_content(
        db: AsyncSession,
        content: Content,
        publisher: User,
        scheduled_at: Optional[datetime] = None,
    ) -> Content:
        """
        Publish content immediately or schedule for later.

        Args:
            db: Database session
            content: Content to publish
            publisher: User publishing content
            scheduled_at: Optional scheduled publish time

        Returns:
            Updated Content instance

        Raises:
            ValueError: If transition is invalid or validation fails
        """
        # Validate state transition
        ContentStateMachine.validate_transition(content.status, ContentStatus.PUBLISHED)

        # Generate canonical URL if not set
        if not content.canonical_url:
            content.canonical_url = ContentService._generate_canonical_url(
                content.content_type, content.slug
            )

        # Validate content for publishing
        content_data = {
            "title": content.title,
            "slug": content.slug,
            "content": content.content,
            "meta_title": content.meta_title,
            "meta_description": content.meta_description,
            "canonical_url": content.canonical_url,
        }
        is_valid, error = ContentLifecycleValidator.validate_for_transition(
            content_data, ContentStatus.PUBLISHED
        )
        if not is_valid:
            raise ValueError(f"Content validation failed: {error}")

        # Create version snapshot before publishing
        await ContentService._create_version_snapshot(db, content, publisher)

        # Update status
        if scheduled_at:
            # Schedule for later
            content.scheduled_publish_at = scheduled_at
            # Status remains REVIEW until cron job publishes
        else:
            # Publish immediately
            content.status = ContentStatus.PUBLISHED
            content.published_at = datetime.utcnow()
            content.published_by = publisher.id
            content.version += 1

        content.updated_by = publisher.id

        await db.commit()
        await db.refresh(content)

        return content

    @staticmethod
    async def unpublish_content(
        db: AsyncSession, content: Content, user: User, reason: str
    ) -> Content:
        """
        Unpublish content (temporarily hide).

        Args:
            db: Database session
            content: Content to unpublish
            user: User unpublishing content
            reason: Unpublish reason

        Returns:
            Updated Content instance

        Raises:
            ValueError: If transition is invalid or reason not provided
        """
        if not reason or not reason.strip():
            raise ValueError("Unpublish reason is required")

        # Validate state transition
        ContentStateMachine.validate_transition(
            content.status, ContentStatus.UNPUBLISHED
        )

        # Update status
        content.status = ContentStatus.UNPUBLISHED
        content.unpublished_at = datetime.utcnow()
        content.unpublish_reason = reason
        content.updated_by = user.id

        await db.commit()
        await db.refresh(content)

        return content

    @staticmethod
    async def archive_content(
        db: AsyncSession, content: Content, user: User, reason: str
    ) -> Content:
        """
        Archive content (permanent removal from public view).

        Args:
            db: Database session
            content: Content to archive
            user: User archiving content
            reason: Archive reason

        Returns:
            Updated Content instance

        Raises:
            ValueError: If transition is invalid
        """
        # Validate state transition
        ContentStateMachine.validate_transition(content.status, ContentStatus.ARCHIVED)

        # Update status
        content.status = ContentStatus.ARCHIVED
        content.updated_by = user.id

        # Store reason in extra_metadata
        if not content.extra_metadata:
            content.extra_metadata = {}
        content.extra_metadata["archive_reason"] = reason
        content.extra_metadata["archived_at"] = datetime.utcnow().isoformat()
        content.extra_metadata["archived_by"] = user.id

        await db.commit()
        await db.refresh(content)

        return content

    @staticmethod
    async def rollback_to_version(
        db: AsyncSession, content: Content, version_number: int, user: User
    ) -> Content:
        """
        Rollback content to a previous version.

        Args:
            db: Database session
            content: Content to rollback
            version_number: Version to rollback to
            user: User performing rollback

        Returns:
            Updated Content instance

        Raises:
            ValueError: If version not found or content not published
        """
        if content.status != ContentStatus.PUBLISHED:
            raise ValueError("Can only rollback published content")

        # Find version
        stmt = select(ContentVersion).where(
            and_(
                ContentVersion.content_id == content.id,
                ContentVersion.version == version_number,
            )
        )
        result = await db.execute(stmt)
        version = result.scalar_one_or_none()

        if not version:
            raise ValueError(f"Version {version_number} not found")

        # Restore snapshot data
        snapshot = version.snapshot_data
        for key, value in snapshot.items():
            if hasattr(content, key) and key not in ["id", "created_at", "created_by"]:
                setattr(content, key, value)

        # Create new version for rollback
        content.version += 1
        await ContentService._create_version_snapshot(db, content, user)

        content.updated_by = user.id

        # Store rollback extra_metadata
        if not content.extra_metadata:
            content.extra_metadata = {}
        content.extra_metadata["last_rollback"] = {
            "from_version": content.version - 1,
            "to_version": version_number,
            "rolled_back_at": datetime.utcnow().isoformat(),
            "rolled_back_by": user.id,
        }

        await db.commit()
        await db.refresh(content)

        return content

    @staticmethod
    async def get_published_content(
        db: AsyncSession,
        params: PaginatedParams,
        content_type: Optional[ContentType] = None,
        tenant_id: Optional[int] = None,
        is_public: bool = True,
    ) -> dict:
        """
        Get published content with tenant filtering and standardized pagination.
        """
        query = select(Content).where(Content.status == ContentStatus.PUBLISHED)

        if content_type:
            query = query.where(Content.content_type == content_type)

        # Apply tenant filtering via visibility rules
        if tenant_id or is_public:
            query = query.join(ContentVisibility)
            if is_public:
                query = query.where(ContentVisibility.is_public == True)
            if tenant_id:
                query = query.where(
                    or_(
                        ContentVisibility.tenant_id == tenant_id,
                        ContentVisibility.tenant_id.is_(None),
                    )
                )

        return await paginate_query(
            db=db,
            query=query,
            model=Content,
            params=params,
            search_fields=[
                "title",
                "content",
                "excerpt",
                "meta_title",
                "meta_description",
            ],
        )

    @staticmethod
    async def list_all_content(
        db: AsyncSession,
        params: PaginatedParams,
        content_type: Optional[ContentType] = None,
        status: Optional[ContentStatus] = None,
    ) -> dict:
        """
        Admin: List all content with standardized pagination.
        """
        query = select(Content)
        if content_type:
            query = query.where(Content.content_type == content_type)
        if status:
            query = query.where(Content.status == status)

        return await paginate_query(
            db=db,
            query=query,
            model=Content,
            params=params,
            search_fields=[
                "title",
                "content",
                "excerpt",
                "meta_title",
                "meta_description",
            ],
        )

    @staticmethod
    async def track_click(db: AsyncSession, content_id: int) -> None:
        """Increment click count for content (e.g., banner click)."""
        from sqlalchemy import update

        await db.execute(
            update(Content)
            .where(Content.id == content_id)
            .values(click_count=Content.click_count + 1)
        )
        await db.commit()

    @staticmethod
    async def track_view(db: AsyncSession, content_id: int) -> None:
        """Increment view count for content."""
        from sqlalchemy import update

        await db.execute(
            update(Content)
            .where(Content.id == content_id)
            .values(view_count=Content.view_count + 1)
        )
        await db.commit()

    @staticmethod
    async def _create_version_snapshot(
        db: AsyncSession, content: Content, user: User
    ) -> ContentVersion:
        """
        Create immutable version snapshot.

        Args:
            db: Database session
            content: Content to snapshot
            user: User creating snapshot

        Returns:
            Created ContentVersion instance
        """
        snapshot_data = {
            "title": content.title,
            "slug": content.slug,
            "content": content.content,
            "excerpt": content.excerpt,
            "meta_title": content.meta_title,
            "meta_description": content.meta_description,
            "canonical_url": content.canonical_url,
            "og_title": content.og_title,
            "og_description": content.og_description,
            "og_image_url": content.og_image_url,
            "extra_metadata": content.extra_metadata,
            "sections": content.sections,
        }

        version = ContentVersion(
            content_id=content.id,
            version=content.version,
            snapshot_data=snapshot_data,
            published_by=user.id,
            published_at=datetime.utcnow(),
        )

        db.add(version)
        await db.commit()

        return version

    @staticmethod
    def _generate_canonical_url(content_type: ContentType, slug: str) -> str:
        """
        Generate canonical URL for content.

        Args:
            content_type: Content type
            slug: Content slug

        Returns:
            Canonical URL
        """
        base_url = "https://biggift.com"  # TODO: Move to config

        type_prefix = {
            ContentType.BLOG: "/blog",
            ContentType.CASE_STUDY: "/case-studies",
            ContentType.CATALOGUE: "/catalogues",
            ContentType.STATIC_PAGE: "",
            ContentType.BANNER: "/banners",
        }

        prefix = type_prefix.get(content_type, "")
        return f"{base_url}{prefix}/{slug}"
