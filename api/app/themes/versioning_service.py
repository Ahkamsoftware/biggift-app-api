"""
Theme Versioning Service

Handles theme versioning for tracking changes and maintaining kit references.
"""

from typing import Optional, List
from sqlalchemy.orm import Session
from datetime import datetime

from app.themes.models import Theme, ThemeProduct
from app.themes.enums import ThemeStatus
from app.users.models import User


class ThemeVersioningService:
    """
    Service for managing theme versions.

    Rules:
    - Major edits (product list changes) create new versions
    - Old kits reference old versions
    - Catalog shows latest version
    """

    @staticmethod
    def create_new_version(db: Session, theme: Theme, user: User, reason: str) -> Theme:
        """
        Create a new version of a theme.

        Args:
            db: Database session
            theme: Theme to version
            user: User creating version
            reason: Reason for versioning

        Returns:
            New Theme instance (new version)
        """
        # Create new theme as copy
        new_theme = Theme(
            theme_type=theme.theme_type,
            vendor_id=theme.vendor_id,
            created_by_user_id=user.id,
            title=theme.title,
            description=theme.description,
            slug=theme.slug,  # Same slug (will be latest version)
            meta_description=theme.meta_description,
            meta_keywords=theme.meta_keywords,
            og_image_url=theme.og_image_url,
            og_title=theme.og_title,
            og_description=theme.og_description,
            canonical_url=theme.canonical_url,
            status=theme.status,
            visibility=theme.visibility,
            selection_mode=theme.selection_mode,
            category_id=theme.category_id,
            subcategory_id=theme.subcategory_id,
            campaign_start_date=theme.campaign_start_date,
            campaign_end_date=theme.campaign_end_date,
            banner_image_url=theme.banner_image_url,
            display_order=theme.display_order,
            is_featured=theme.is_featured,
            version=theme.version + 1,
            parent_theme_id=theme.id,
            extra_data={
                "versioning_reason": reason,
                "versioned_at": datetime.utcnow().isoformat(),
                "versioned_by_user_id": user.id,
            },
        )

        db.add(new_theme)
        db.flush()

        # Copy theme products
        theme_products = (
            db.query(ThemeProduct).filter(ThemeProduct.theme_id == theme.id).all()
        )

        for tp in theme_products:
            new_tp = ThemeProduct(
                theme_id=new_theme.id,
                product_id=tp.product_id,
                display_order=tp.display_order,
                is_excluded=tp.is_excluded,
                added_by_user_id=user.id,
            )
            db.add(new_tp)

        # Archive old version
        theme.status = ThemeStatus.ARCHIVED

        db.commit()
        db.refresh(new_theme)

        return new_theme

    @staticmethod
    def get_theme_versions(db: Session, theme: Theme) -> List[Theme]:
        """
        Get all versions of a theme.

        Args:
            db: Database session
            theme: Theme to get versions for

        Returns:
            List of Theme instances (all versions)
        """
        # Get root theme
        root_theme_id = theme.parent_theme_id if theme.parent_theme_id else theme.id

        # Get all versions
        versions = (
            db.query(Theme)
            .filter(
                (Theme.id == root_theme_id) | (Theme.parent_theme_id == root_theme_id)
            )
            .order_by(Theme.version.desc())
            .all()
        )

        return versions

    @staticmethod
    def get_latest_version(db: Session, slug: str) -> Optional[Theme]:
        """
        Get the latest version of a theme by slug.

        Args:
            db: Database session
            slug: Theme slug

        Returns:
            Latest Theme instance or None
        """
        theme = (
            db.query(Theme)
            .filter(Theme.slug == slug)
            .order_by(Theme.version.desc())
            .first()
        )

        return theme

    @staticmethod
    def should_create_new_version(theme: Theme, update_data: dict) -> bool:
        """
        Determine if update requires new version.

        Args:
            theme: Theme being updated
            update_data: Update data

        Returns:
            True if new version should be created
        """
        # Fields that trigger versioning
        versioning_fields = ["selection_mode", "category_id", "subcategory_id"]

        # Check if any versioning field is being updated
        for field in versioning_fields:
            if field in update_data:
                return True

        # Product list changes trigger versioning (handled separately)

        return False
