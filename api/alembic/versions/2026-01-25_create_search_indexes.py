"""
Create Search Indexes

Revision ID: 2026_01_25_create_search_indexes
Revises: previous_migration
Create Date: 2026-01-25 15:40:00

Adds indexes for search performance across products, themes, and CMS content.
"""

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "2026_01_25_create_search_indexes"
down_revision = "b4f10fb39ed9"  # Changed to depend on add_theme_and_kit_tables
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Add search performance indexes"""

    # Products indexes (some may already exist)
    # Composite index for vendor + status + visibility filtering
    op.create_index(
        "ix_products_vendor_status_visibility",
        "products",
        ["vendor_id", "status", "visibility"],
        unique=False,
        if_not_exists=True,
    )

    # Index for subcategory + status filtering
    op.create_index(
        "ix_products_subcategory_status",
        "products",
        ["subcategory_id", "status"],
        unique=False,
        if_not_exists=True,
    )

    # Themes indexes
    # Composite index for vendor + status + visibility
    op.create_index(
        "ix_themes_vendor_status_visibility",
        "themes",
        ["vendor_id", "status", "visibility"],
        unique=False,
        if_not_exists=True,
    )

    # Index for theme_type + status filtering
    op.create_index(
        "ix_themes_type_status_visibility",
        "themes",
        ["theme_type", "status", "visibility"],
        unique=False,
        if_not_exists=True,
    )


def downgrade() -> None:
    """Remove search indexes"""

    # Drop products indexes
    op.drop_index("ix_products_vendor_status_visibility", table_name="products")
    op.drop_index("ix_products_subcategory_status", table_name="products")

    # Drop themes indexes
    op.drop_index("ix_themes_vendor_status_visibility", table_name="themes")
    op.drop_index("ix_themes_type_status_visibility", table_name="themes")
