"""
Theme State Machine Service

Handles theme lifecycle state transitions with audit logging.
"""

from typing import Optional
from sqlalchemy.ext.asyncio import AsyncSession
from datetime import datetime

from app.themes.models import Theme, ThemeStateHistory
from app.themes.enums import ThemeStatus
from app.users.models import User


class ThemeStateMachine:
    """
    Service for managing theme state transitions.

    State Machine:
    DRAFT -> REVIEW -> PUBLISHED -> UNPUBLISHED -> ARCHIVED
    DRAFT -> ARCHIVED (discard)
    REVIEW -> DRAFT (request changes)
    PUBLISHED -> ARCHIVED (retire)
    """

    # Valid state transitions
    VALID_TRANSITIONS = {
        ThemeStatus.DRAFT: [ThemeStatus.REVIEW, ThemeStatus.ARCHIVED],
        ThemeStatus.REVIEW: [
            ThemeStatus.DRAFT,
            ThemeStatus.PUBLISHED,
            ThemeStatus.ARCHIVED,
        ],
        ThemeStatus.PUBLISHED: [ThemeStatus.UNPUBLISHED, ThemeStatus.ARCHIVED],
        ThemeStatus.UNPUBLISHED: [ThemeStatus.PUBLISHED, ThemeStatus.ARCHIVED],
        ThemeStatus.ARCHIVED: [],  # Terminal state
    }

    @staticmethod
    def can_transition(from_status: ThemeStatus, to_status: ThemeStatus) -> bool:
        """
        Check if state transition is valid.

        Args:
            from_status: Current status
            to_status: Target status

        Returns:
            True if transition is valid, False otherwise
        """
        return to_status in ThemeStateMachine.VALID_TRANSITIONS.get(from_status, [])

    @staticmethod
    async def transition_theme(
        db: AsyncSession,
        theme: Theme,
        to_status: ThemeStatus,
        user: User,
        reason: Optional[str] = None,
    ) -> Theme:
        """
        Transition theme to new status with audit logging.

        Args:
            db: Database session
            theme: Theme to transition
            to_status: Target status
            user: User performing transition
            reason: Optional reason for transition

        Returns:
            Updated Theme instance

        Raises:
            ValueError: If transition is invalid
        """
        from_status = theme.status

        # Check if transition is valid
        if not ThemeStateMachine.can_transition(from_status, to_status):
            raise ValueError(f"Invalid state transition: {from_status} -> {to_status}")

        # Update theme status
        theme.status = to_status

        # Update published_at timestamp if publishing
        if to_status == ThemeStatus.PUBLISHED and not theme.published_at:
            theme.published_at = datetime.utcnow()

        # Create audit record
        history = ThemeStateHistory(
            theme_id=theme.id,
            from_status=from_status,
            to_status=to_status,
            changed_by_user_id=user.id,
            reason=reason,
            audit_metadata={
                "transition_time": datetime.utcnow().isoformat(),
                "user_type": user.user_type.value if user.user_type else None,
            },
        )

        db.add(history)
        await db.commit()
        await db.refresh(theme)

        return theme

    @staticmethod
    async def submit_for_review(db: AsyncSession, theme: Theme, user: User) -> Theme:
        """
        Submit theme for review.

        Args:
            db: Database session
            theme: Theme to submit
            user: User submitting theme

        Returns:
            Updated Theme instance
        """
        return await ThemeStateMachine.transition_theme(
            db, theme, ThemeStatus.REVIEW, user, "Submitted for review"
        )

    @staticmethod
    async def publish_theme(db: AsyncSession, theme: Theme, user: User) -> Theme:
        """
        Publish theme (make live in catalog).

        Args:
            db: Database session
            theme: Theme to publish
            user: User publishing theme

        Returns:
            Updated Theme instance
        """
        # Validate theme is ready for publishing
        # TODO: Add validation checks (has products, valid pricing, etc.)

        return await ThemeStateMachine.transition_theme(
            db, theme, ThemeStatus.PUBLISHED, user, "Published to catalog"
        )

    @staticmethod
    async def unpublish_theme(
        db: AsyncSession, theme: Theme, user: User, reason: str
    ) -> Theme:
        """
        Unpublish theme (temporarily hide from catalog).

        Args:
            db: Database session
            theme: Theme to unpublish
            user: User unpublishing theme
            reason: Reason for unpublishing

        Returns:
            Updated Theme instance
        """
        return await ThemeStateMachine.transition_theme(
            db, theme, ThemeStatus.UNPUBLISHED, user, reason
        )

    @staticmethod
    async def archive_theme(
        db: AsyncSession, theme: Theme, user: User, reason: str
    ) -> Theme:
        """
        Archive theme (soft delete).

        Args:
            db: Database session
            theme: Theme to archive
            user: User archiving theme
            reason: Reason for archiving

        Returns:
            Updated Theme instance
        """
        return await ThemeStateMachine.transition_theme(
            db, theme, ThemeStatus.ARCHIVED, user, reason
        )

    @staticmethod
    async def request_changes(
        db: AsyncSession, theme: Theme, user: User, reason: str
    ) -> Theme:
        """
        Request changes to theme (move from REVIEW back to DRAFT).

        Args:
            db: Database session
            theme: Theme to request changes for
            user: User requesting changes
            reason: Reason for requesting changes

        Returns:
            Updated Theme instance
        """
        return await ThemeStateMachine.transition_theme(
            db, theme, ThemeStatus.DRAFT, user, f"Changes requested: {reason}"
        )
