"""Add wizard_completeness and key_features to themes

Revision ID: 2026_03_01_themes_wizard
Revises: 
Create Date: 2026-03-01 10:00:00.000000

This migration adds:
1. wizard_completeness JSON column for tracking 3-step workflow
2. key_features JSON column for theme highlights
3. thumbnail_image_url column for theme cards

These fields enable the new 3-step theme creation workflow.

NOTE: This migration creates the themes table if it doesn't exist (handles divergent migration branches).
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql
from sqlalchemy.engine.reflection import Inspector

# revision identifiers, used by Alembic.
revision = '2026_03_01_themes_wizard'
down_revision = 'merge_email_phone_001'
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Add wizard tracking columns to themes table, or create table if missing."""
    
    conn = op.get_bind()
    inspector = Inspector.from_engine(conn)
    
    # Check if themes table exists
    if 'themes' not in inspector.get_table_names():
        # Table doesn't exist - create it with all columns including new ones
        op.create_table(
            "themes",
            sa.Column("id", sa.Integer(), nullable=False),
            sa.Column("theme_type", sa.String(length=50), nullable=False),
            sa.Column("vendor_id", sa.Integer(), nullable=True),
            sa.Column("created_by_user_id", sa.Integer(), nullable=False),
            sa.Column("title", sa.String(length=200), nullable=False),
            sa.Column("description", sa.Text(), nullable=False),
            sa.Column("slug", sa.String(length=250), nullable=False),
            sa.Column("meta_description", sa.String(length=300), nullable=True),
            sa.Column("meta_keywords", sa.String(length=500), nullable=True),
            sa.Column("og_image_url", sa.String(length=500), nullable=True),
            sa.Column("og_title", sa.String(length=200), nullable=True),
            sa.Column("og_description", sa.String(length=300), nullable=True),
            sa.Column("canonical_url", sa.String(length=500), nullable=True),
            sa.Column("status", sa.String(length=50), nullable=False),
            sa.Column("visibility", sa.String(length=50), nullable=False),
            sa.Column("selection_mode", sa.String(length=50), nullable=False),
            sa.Column("category_id", sa.Integer(), nullable=True),
            sa.Column("subcategory_id", sa.Integer(), nullable=True),
            sa.Column("campaign_start_date", sa.DateTime(), nullable=True),
            sa.Column("campaign_end_date", sa.DateTime(), nullable=True),
            sa.Column("banner_image_url", sa.String(length=500), nullable=True),
            sa.Column("display_order", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("is_featured", sa.Boolean(), nullable=False, server_default="0"),
            sa.Column("version", sa.Integer(), nullable=False, server_default="1"),
            sa.Column("parent_theme_id", sa.Integer(), nullable=True),
            sa.Column("extra_data", sa.JSON(), nullable=True),
            # NEW COLUMNS for 3-step workflow
            sa.Column(
                'wizard_completeness',
                sa.JSON(),
                nullable=False,
                server_default='{"step_1": false, "step_2": false, "step_3": false}',
            ),
            sa.Column('key_features', sa.JSON(), nullable=True),
            sa.Column('thumbnail_image_url', sa.String(500), nullable=True),
            sa.Column(
                "created_at",
                sa.DateTime(),
                server_default=sa.text("CURRENT_TIMESTAMP"),
                nullable=False,
            ),
            sa.Column(
                "updated_at",
                sa.DateTime(),
                server_default=sa.text("CURRENT_TIMESTAMP"),
                nullable=False,
            ),
            sa.Column("published_at", sa.DateTime(), nullable=True),
            sa.ForeignKeyConstraint(
                ["category_id"], ["categories.id"], ondelete="SET NULL"
            ),
            sa.ForeignKeyConstraint(
                ["created_by_user_id"], ["users.id"], ondelete="RESTRICT"
            ),
            sa.ForeignKeyConstraint(
                ["parent_theme_id"], ["themes.id"], ondelete="SET NULL"
            ),
            sa.ForeignKeyConstraint(
                ["subcategory_id"], ["subcategories.id"], ondelete="SET NULL"
            ),
            sa.ForeignKeyConstraint(["vendor_id"], ["vendors.id"], ondelete="CASCADE"),
            sa.CheckConstraint(
                "(theme_type = 'VENDOR' AND vendor_id IS NOT NULL) OR (theme_type != 'VENDOR')",
                name="ck_vendor_theme_has_vendor",
            ),
            sa.CheckConstraint(
                "(theme_type IN ('PLATFORM', 'CAMPAIGN') AND vendor_id IS NULL) OR (theme_type = 'VENDOR')",
                name="ck_platform_theme_no_vendor",
            ),
            sa.CheckConstraint(
                "(theme_type = 'CAMPAIGN' AND campaign_start_date IS NOT NULL AND campaign_end_date IS NOT NULL) OR (theme_type != 'CAMPAIGN')",
                name="ck_campaign_has_dates",
            ),
            sa.PrimaryKeyConstraint("id"),
            sa.UniqueConstraint("slug"),
        )
        
        # Create indexes
        op.create_index("ix_themes_id", "themes", ["id"])
        op.create_index("ix_themes_theme_type", "themes", ["theme_type"])
        op.create_index("ix_themes_vendor_id", "themes", ["vendor_id"])
        op.create_index("ix_themes_slug", "themes", ["slug"])
        op.create_index("ix_themes_status", "themes", ["status"])
        op.create_index("ix_themes_created_at", "themes", ["created_at"])
        op.create_index("ix_themes_vendor_status", "themes", ["vendor_id", "status"])
        op.create_index("ix_themes_type_status", "themes", ["theme_type", "status"])
        op.create_index(
            "ix_themes_campaign_dates",
            "themes",
            ["campaign_start_date", "campaign_end_date"],
        )
        op.create_index("ix_themes_featured", "themes", ["is_featured", "display_order"])
        
        # Create theme_products table
        op.create_table(
            "theme_products",
            sa.Column("id", sa.Integer(), nullable=False),
            sa.Column("theme_id", sa.Integer(), nullable=False),
            sa.Column("product_id", sa.Integer(), nullable=False),
            sa.Column("display_order", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("is_excluded", sa.Boolean(), nullable=False, server_default="0"),
            sa.Column("added_by_user_id", sa.Integer(), nullable=False),
            sa.Column(
                "added_at",
                sa.DateTime(),
                server_default=sa.text("CURRENT_TIMESTAMP"),
                nullable=False,
            ),
            sa.ForeignKeyConstraint(
                ["added_by_user_id"], ["users.id"], ondelete="RESTRICT"
            ),
            sa.ForeignKeyConstraint(["product_id"], ["products.id"], ondelete="CASCADE"),
            sa.ForeignKeyConstraint(["theme_id"], ["themes.id"], ondelete="CASCADE"),
            sa.PrimaryKeyConstraint("id"),
            sa.UniqueConstraint("theme_id", "product_id", name="uq_theme_product"),
        )
        op.create_index("ix_theme_products_id", "theme_products", ["id"])
        op.create_index("ix_theme_products_theme_id", "theme_products", ["theme_id"])
        op.create_index("ix_theme_products_product_id", "theme_products", ["product_id"])
        op.create_index(
            "ix_theme_products_theme_order", "theme_products", ["theme_id", "display_order"]
        )
        
        # Create theme_state_history table
        op.create_table(
            "theme_state_history",
            sa.Column("id", sa.Integer(), nullable=False),
            sa.Column("theme_id", sa.Integer(), nullable=False),
            sa.Column("from_status", sa.String(length=50), nullable=True),
            sa.Column("to_status", sa.String(length=50), nullable=False),
            sa.Column("changed_by_user_id", sa.Integer(), nullable=False),
            sa.Column("reason", sa.Text(), nullable=True),
            sa.Column("metadata", sa.JSON(), nullable=True),
            sa.Column(
                "created_at",
                sa.DateTime(),
                server_default=sa.text("CURRENT_TIMESTAMP"),
                nullable=False,
            ),
            sa.ForeignKeyConstraint(
                ["changed_by_user_id"], ["users.id"], ondelete="RESTRICT"
            ),
            sa.ForeignKeyConstraint(["theme_id"], ["themes.id"], ondelete="CASCADE"),
            sa.PrimaryKeyConstraint("id"),
        )
        op.create_index("ix_theme_state_history_id", "theme_state_history", ["id"])
        op.create_index(
            "ix_theme_state_history_theme_id", "theme_state_history", ["theme_id"]
        )
        op.create_index(
            "ix_theme_state_history_created_at", "theme_state_history", ["created_at"]
        )
        op.create_index(
            "ix_theme_state_history_theme_created",
            "theme_state_history",
            ["theme_id", "created_at"],
        )
    else:
        # Table exists - just add new columns if they don't exist
        columns = [col['name'] for col in inspector.get_columns('themes')]
        
        if 'wizard_completeness' not in columns:
            op.add_column(
                'themes',
                sa.Column(
                    'wizard_completeness',
                    sa.JSON(),
                    nullable=False,
                    server_default='{"step_1": false, "step_2": false, "step_3": false}',
                )
            )
        
        if 'key_features' not in columns:
            op.add_column(
                'themes',
                sa.Column(
                    'key_features',
                    sa.JSON(),
                    nullable=True,
                )
            )
        
        if 'thumbnail_image_url' not in columns:
            op.add_column(
                'themes',
                sa.Column(
                    'thumbnail_image_url',
                    sa.String(500),
                    nullable=True,
                )
            )


def downgrade() -> None:
    """Remove wizard tracking columns from themes table."""
    
    conn = op.get_bind()
    inspector = Inspector.from_engine(conn)
    
    if 'themes' in inspector.get_table_names():
        columns = [col['name'] for col in inspector.get_columns('themes')]
        
        if 'thumbnail_image_url' in columns:
            op.drop_column('themes', 'thumbnail_image_url')
        if 'key_features' in columns:
            op.drop_column('themes', 'key_features')
        if 'wizard_completeness' in columns:
            op.drop_column('themes', 'wizard_completeness')
