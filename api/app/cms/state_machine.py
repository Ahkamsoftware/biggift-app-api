"""
Content State Machine
Enforces DRAFT → REVIEW → PUBLISHED → UNPUBLISHED → ARCHIVED workflow
"""

from typing import Dict, Set, Optional
from app.cms.enums import ContentStatus


class ContentStateMachine:
    """
    Enforces valid state transitions for content lifecycle.
    """

    # Valid state transitions
    TRANSITIONS: Dict[ContentStatus, Set[ContentStatus]] = {
        ContentStatus.DRAFT: {
            ContentStatus.REVIEW,  # Submit for review
        },
        ContentStatus.REVIEW: {
            ContentStatus.DRAFT,  # Request changes
            ContentStatus.PUBLISHED,  # Approve & publish
        },
        ContentStatus.PUBLISHED: {
            ContentStatus.UNPUBLISHED,  # Unpublish
            ContentStatus.ARCHIVED,  # Archive
        },
        ContentStatus.UNPUBLISHED: {
            ContentStatus.PUBLISHED,  # Republish
            ContentStatus.ARCHIVED,  # Archive
        },
        ContentStatus.ARCHIVED: set(),  # Terminal state, no transitions
    }

    @classmethod
    def can_transition(
        cls, from_status: ContentStatus, to_status: ContentStatus
    ) -> bool:
        """
        Check if transition from one status to another is valid.

        Args:
            from_status: Current content status
            to_status: Desired content status

        Returns:
            True if transition is valid, False otherwise
        """
        return to_status in cls.TRANSITIONS.get(from_status, set())

    @classmethod
    def get_allowed_transitions(cls, from_status: ContentStatus) -> Set[ContentStatus]:
        """
        Get all allowed transitions from a given status.

        Args:
            from_status: Current content status

        Returns:
            Set of allowed target statuses
        """
        return cls.TRANSITIONS.get(from_status, set())

    @classmethod
    def validate_transition(
        cls, from_status: ContentStatus, to_status: ContentStatus
    ) -> None:
        """
        Validate state transition, raise exception if invalid.

        Args:
            from_status: Current content status
            to_status: Desired content status

        Raises:
            ValueError: If transition is not allowed
        """
        if not cls.can_transition(from_status, to_status):
            allowed = cls.get_allowed_transitions(from_status)
            raise ValueError(
                f"Invalid state transition: {from_status} → {to_status}. "
                f"Allowed transitions from {from_status}: {allowed}"
            )


class ContentLifecycleValidator:
    """
    Validates content data at different lifecycle stages.
    """

    # Required fields for each state transition
    REQUIRED_FIELDS: Dict[ContentStatus, Set[str]] = {
        ContentStatus.DRAFT: set(),  # No required fields for draft
        ContentStatus.REVIEW: {
            "title",
            "slug",
            "content",
            "meta_title",
            "meta_description",
        },  # Must be complete before review
        ContentStatus.PUBLISHED: {
            "title",
            "slug",
            "content",
            "meta_title",
            "meta_description",
            "canonical_url",
        },  # Must have SEO fields
        ContentStatus.UNPUBLISHED: {"unpublish_reason"},  # Must provide reason
        ContentStatus.ARCHIVED: set(),  # No additional requirements
    }

    @classmethod
    def validate_for_transition(
        cls, content_data: dict, to_status: ContentStatus
    ) -> tuple[bool, Optional[str]]:
        """
        Validate content data for a specific state transition.

        Args:
            content_data: Content data dictionary
            to_status: Target status

        Returns:
            Tuple of (is_valid, error_message)
        """
        required_fields = cls.REQUIRED_FIELDS.get(to_status, set())
        missing_fields = []

        for field in required_fields:
            value = content_data.get(field)
            if value is None or (isinstance(value, str) and not value.strip()):
                missing_fields.append(field)

        if missing_fields:
            return (
                False,
                f"Missing required fields for {to_status}: {', '.join(missing_fields)}",
            )

        return True, None

    @classmethod
    def validate_seo_fields(cls, content_data: dict) -> tuple[bool, Optional[str]]:
        """
        Validate SEO field constraints.

        Args:
            content_data: Content data dictionary

        Returns:
            Tuple of (is_valid, error_message)
        """
        errors = []

        # Meta title validation
        meta_title = content_data.get("meta_title", "")
        if meta_title and len(meta_title) > 70:
            errors.append(f"meta_title too long ({len(meta_title)} chars, max 70)")

        # Meta description validation
        meta_description = content_data.get("meta_description", "")
        if meta_description and len(meta_description) > 200:
            errors.append(
                f"meta_description too long ({len(meta_description)} chars, max 200)"
            )

        # Slug validation
        slug = content_data.get("slug", "")
        if slug:
            import re

            if not re.match(r"^[a-z0-9-]+$", slug):
                errors.append(
                    "slug must contain only lowercase letters, numbers, and hyphens"
                )
            if len(slug) > 100:
                errors.append(f"slug too long ({len(slug)} chars, max 100)")

        if errors:
            return False, "; ".join(errors)

        return True, None
