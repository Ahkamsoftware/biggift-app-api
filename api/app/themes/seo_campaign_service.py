"""
SEO & Campaign Management Service

Handles SEO metadata, campaign scheduling, and slug immutability.
"""

from typing import Optional
from sqlalchemy.orm import Session
from datetime import datetime

from app.themes.models import Theme
from app.themes.enums import ThemeStatus


class SEOCampaignService:
    """
    Service for SEO and campaign management.

    Features:
    - SEO metadata validation
    - Campaign scheduling
    - Slug immutability enforcement
    """

    @staticmethod
    def validate_seo_metadata(
        title: str, meta_description: Optional[str], slug: str
    ) -> dict:
        """
        Validate SEO metadata.

        Args:
            title: Theme title
            meta_description: Meta description
            slug: URL slug

        Returns:
            Dict with validation results
        """
        errors = []
        warnings = []

        # Title validation
        if len(title) < 10:
            warnings.append("Title is too short (< 10 characters)")
        if len(title) > 60:
            warnings.append(
                "Title is too long (> 60 characters, may be truncated in search results)"
            )

        # Meta description validation
        if meta_description:
            if len(meta_description) < 50:
                warnings.append("Meta description is too short (< 50 characters)")
            if len(meta_description) > 160:
                warnings.append(
                    "Meta description is too long (> 160 characters, may be truncated)"
                )
        else:
            warnings.append("Meta description is missing (recommended for SEO)")

        # Slug validation
        if len(slug) > 100:
            errors.append("Slug is too long (> 100 characters)")

        import re

        if not re.match(r"^[a-z0-9-]+$", slug):
            errors.append(
                "Slug must contain only lowercase letters, numbers, and hyphens"
            )

        if slug.startswith("-") or slug.endswith("-"):
            errors.append("Slug cannot start or end with a hyphen")

        if "--" in slug:
            warnings.append("Slug contains consecutive hyphens (not recommended)")

        return {"is_valid": len(errors) == 0, "errors": errors, "warnings": warnings}

    @staticmethod
    def can_modify_slug(theme: Theme) -> bool:
        """
        Check if theme slug can be modified.

        Rule: Slugs are immutable after publication.

        Args:
            theme: Theme to check

        Returns:
            True if slug can be modified, False otherwise
        """
        # Slug can only be modified if theme has never been published
        return theme.published_at is None

    @staticmethod
    def is_campaign_active(theme: Theme) -> bool:
        """
        Check if campaign theme is currently active.

        Args:
            theme: Theme to check

        Returns:
            True if campaign is active, False otherwise
        """
        if theme.theme_type != "CAMPAIGN":
            return False

        if not theme.campaign_start_date or not theme.campaign_end_date:
            return False

        now = datetime.utcnow()
        return theme.campaign_start_date <= now <= theme.campaign_end_date

    @staticmethod
    def get_campaign_status(theme: Theme) -> dict:
        """
        Get campaign status details.

        Args:
            theme: Theme to check

        Returns:
            Dict with campaign status
        """
        if theme.theme_type != "CAMPAIGN":
            return {"is_campaign": False}

        now = datetime.utcnow()

        if not theme.campaign_start_date or not theme.campaign_end_date:
            return {
                "is_campaign": True,
                "status": "INVALID",
                "error": "Campaign dates not set",
            }

        if now < theme.campaign_start_date:
            return {
                "is_campaign": True,
                "status": "SCHEDULED",
                "starts_in_seconds": (theme.campaign_start_date - now).total_seconds(),
                "start_date": theme.campaign_start_date.isoformat(),
                "end_date": theme.campaign_end_date.isoformat(),
            }
        elif now > theme.campaign_end_date:
            return {
                "is_campaign": True,
                "status": "EXPIRED",
                "ended_seconds_ago": (now - theme.campaign_end_date).total_seconds(),
                "start_date": theme.campaign_start_date.isoformat(),
                "end_date": theme.campaign_end_date.isoformat(),
            }
        else:
            return {
                "is_campaign": True,
                "status": "ACTIVE",
                "ends_in_seconds": (theme.campaign_end_date - now).total_seconds(),
                "start_date": theme.campaign_start_date.isoformat(),
                "end_date": theme.campaign_end_date.isoformat(),
            }

    @staticmethod
    def get_themes_needing_campaign_update(db: Session) -> dict:
        """
        Get themes that need campaign status updates.

        Returns:
            Dict with themes to activate and deactivate
        """
        now = datetime.utcnow()

        # Themes to activate (campaign started, not yet published)
        to_activate = (
            db.query(Theme)
            .filter(
                Theme.theme_type == "CAMPAIGN",
                Theme.status == ThemeStatus.DRAFT,
                Theme.campaign_start_date <= now,
                Theme.campaign_end_date > now,
            )
            .all()
        )

        # Themes to deactivate (campaign ended, still published)
        to_deactivate = (
            db.query(Theme)
            .filter(
                Theme.theme_type == "CAMPAIGN",
                Theme.status == ThemeStatus.PUBLISHED,
                Theme.campaign_end_date < now,
            )
            .all()
        )

        return {"to_activate": to_activate, "to_deactivate": to_deactivate}

    @staticmethod
    def generate_slug_from_title(title: str) -> str:
        """
        Generate URL-safe slug from title.

        Args:
            title: Theme title

        Returns:
            URL-safe slug
        """
        import re

        # Convert to lowercase
        slug = title.lower()

        # Replace spaces with hyphens
        slug = slug.replace(" ", "-")

        # Remove special characters
        slug = re.sub(r"[^a-z0-9-]", "", slug)

        # Remove consecutive hyphens
        slug = re.sub(r"-+", "-", slug)

        # Remove leading/trailing hyphens
        slug = slug.strip("-")

        return slug
