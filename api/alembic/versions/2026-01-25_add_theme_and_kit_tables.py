"""add_theme_and_kit_tables

Revision ID: b4f10fb39ed9
Revises: e0d0f682a367
Create Date: 2026-01-25 11:46:09.538838

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "b4f10fb39ed9"
down_revision: Union[str, Sequence[str], None] = "sync_catalog_models"  # Changed to depend on sync_catalog_models (needs categories/subcategories)
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema: Create theme and kit tables."""

    # Create themes table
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

    # Create kits table
    op.create_table(
        "kits",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("order_id", sa.Integer(), nullable=False),
        sa.Column("theme_id", sa.Integer(), nullable=False),
        sa.Column("theme_version", sa.Integer(), nullable=False),
        sa.Column("theme_title", sa.String(length=200), nullable=False),
        sa.Column("theme_description", sa.Text(), nullable=False),
        sa.Column("subtotal", sa.Numeric(precision=10, scale=2), nullable=False),
        sa.Column(
            "theme_discount",
            sa.Numeric(precision=10, scale=2),
            nullable=False,
            server_default="0.00",
        ),
        sa.Column(
            "tax_amount",
            sa.Numeric(precision=10, scale=2),
            nullable=False,
            server_default="0.00",
        ),
        sa.Column("total", sa.Numeric(precision=10, scale=2), nullable=False),
        sa.Column("status", sa.String(length=50), nullable=False),
        sa.Column(
            "requires_customization", sa.Boolean(), nullable=False, server_default="0"
        ),
        sa.Column(
            "customization_approved_count",
            sa.Integer(),
            nullable=False,
            server_default="0",
        ),
        sa.Column(
            "customization_rejected_count",
            sa.Integer(),
            nullable=False,
            server_default="0",
        ),
        sa.Column("extra_data", sa.JSON(), nullable=True),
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
        sa.ForeignKeyConstraint(["order_id"], ["orders.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["theme_id"], ["themes.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_kits_id", "kits", ["id"])
    op.create_index("ix_kits_order_id", "kits", ["order_id"])
    op.create_index("ix_kits_theme_id", "kits", ["theme_id"])
    op.create_index("ix_kits_status", "kits", ["status"])
    op.create_index("ix_kits_created_at", "kits", ["created_at"])
    op.create_index("ix_kits_order_status", "kits", ["order_id", "status"])
    op.create_index("ix_kits_theme_created", "kits", ["theme_id", "created_at"])

    # Create kit_items table
    op.create_table(
        "kit_items",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("kit_id", sa.Integer(), nullable=False),
        sa.Column("product_id", sa.Integer(), nullable=False),
        sa.Column("variant_id", sa.Integer(), nullable=True),
        sa.Column("product_name", sa.String(length=200), nullable=False),
        sa.Column("product_sku", sa.String(length=100), nullable=True),
        sa.Column("variant_name", sa.String(length=200), nullable=True),
        sa.Column("unit_price", sa.Numeric(precision=10, scale=2), nullable=False),
        sa.Column(
            "tax_rate",
            sa.Numeric(precision=5, scale=2),
            nullable=False,
            server_default="0.00",
        ),
        sa.Column(
            "tax_amount",
            sa.Numeric(precision=10, scale=2),
            nullable=False,
            server_default="0.00",
        ),
        sa.Column("total", sa.Numeric(precision=10, scale=2), nullable=False),
        sa.Column(
            "requires_customization", sa.Boolean(), nullable=False, server_default="0"
        ),
        sa.Column("customization_id", sa.Integer(), nullable=True),
        sa.Column("customization_status", sa.String(length=50), nullable=True),
        sa.Column("display_order", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("extra_data", sa.JSON(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["customization_id"], ["customizations.id"], ondelete="SET NULL"
        ),
        sa.ForeignKeyConstraint(["kit_id"], ["kits.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["product_id"], ["products.id"], ondelete="RESTRICT"),
        # NOTE: product_variants table is created in 2026-01-26_add_disputes_module.py
        # This FK can be added later if needed
        # sa.ForeignKeyConstraint(
        #     ["variant_id"], ["product_variants.id"], ondelete="RESTRICT"
        # ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_kit_items_id", "kit_items", ["id"])
    op.create_index("ix_kit_items_kit_id", "kit_items", ["kit_id"])
    op.create_index("ix_kit_items_product_id", "kit_items", ["product_id"])
    op.create_index("ix_kit_items_customization_id", "kit_items", ["customization_id"])
    op.create_index("ix_kit_items_kit_order", "kit_items", ["kit_id", "display_order"])


def downgrade() -> None:
    """Downgrade schema: Drop theme and kit tables."""
    op.drop_table("kit_items")
    op.drop_table("kits")
    op.drop_table("theme_state_history")
    op.drop_table("theme_products")
    op.drop_table("themes")
