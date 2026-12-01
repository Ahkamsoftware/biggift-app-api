"""sync_catalog_and_product_models

Revision ID: sync_catalog_models
Revises: 2026_01_25_create_export_tables
Create Date: 2026-01-25 15:59:24.836278

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "sync_catalog_models"
down_revision: Union[str, Sequence[str], None] = "cms_tables_v1"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Sync catalog and product models."""

    # 1. Create categories table
    op.create_table(
        "categories",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(length=100), nullable=False),
        sa.Column("slug", sa.String(length=120), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default="1"),
        sa.Column(
            "created_at",
            sa.DateTime(),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("name"),
        sa.UniqueConstraint("slug"),
    )
    op.create_index("ix_categories_id", "categories", ["id"])

    # 2. Create subcategories table
    op.create_table(
        "subcategories",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("category_id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(length=100), nullable=False),
        sa.Column("slug", sa.String(length=120), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default="1"),
        sa.Column(
            "created_at",
            sa.DateTime(),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["category_id"], ["categories.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("name"),
        sa.UniqueConstraint("slug"),
    )
    op.create_index("ix_subcategories_id", "subcategories", ["id"])
    op.create_index("ix_subcategories_category_id", "subcategories", ["category_id"])

    # 3. Update products table (using batch_alter_table for SQLite compatibility)
    with op.batch_alter_table("products") as batch_op:
        # Add missing columns
        batch_op.add_column(sa.Column("vendor_id", sa.Integer(), nullable=True))
        batch_op.add_column(
            sa.Column("subcategory_id", sa.Integer(), nullable=True)
        )  # Allow NULL initially to sync existing data
        batch_op.add_column(sa.Column("slug", sa.String(length=255), nullable=True))
        batch_op.add_column(
            sa.Column("thumbnail_url", sa.String(length=500), nullable=True)
        )
        batch_op.add_column(
            sa.Column(
                "status", sa.String(length=50), nullable=False, server_default="DRAFT"
            )
        )
        batch_op.add_column(
            sa.Column(
                "visibility",
                sa.String(length=50),
                nullable=False,
                server_default="PUBLIC",
            )
        )
        batch_op.add_column(
            sa.Column(
                "tax_rate",
                sa.Numeric(precision=5, scale=2),
                nullable=False,
                server_default="0",
            )
        )
        batch_op.add_column(
            sa.Column("meta_title", sa.String(length=255), nullable=True)
        )
        batch_op.add_column(sa.Column("meta_description", sa.Text(), nullable=True))

        # Rename price to base_price
        batch_op.alter_column("price", new_column_name="base_price")

        # Add foreign key constraints
        batch_op.create_foreign_key(
            "fk_products_vendor", "vendors", ["vendor_id"], ["id"], ondelete="SET NULL"
        )
        batch_op.create_foreign_key(
            "fk_products_subcategory",
            "subcategories",
            ["subcategory_id"],
            ["id"],
            ondelete="SET NULL",
        )

        # Add unique constraints
        batch_op.create_unique_constraint("uq_products_slug", ["slug"])

        # Add indexes
        batch_op.create_index("ix_products_vendor_id", ["vendor_id"])
        batch_op.create_index("ix_products_subcategory_id", ["subcategory_id"])
        batch_op.create_index("ix_products_slug", ["slug"])
        batch_op.create_index("ix_products_status", ["status"])
        batch_op.create_index("ix_products_visibility", ["visibility"])


def downgrade() -> None:
    """Downgrade schema."""
    with op.batch_alter_table("products") as batch_op:
        batch_op.drop_index("ix_products_visibility")
        batch_op.drop_index("ix_products_status")
        batch_op.drop_index("ix_products_slug")
        batch_op.drop_index("ix_products_subcategory_id")
        batch_op.drop_index("ix_products_vendor_id")
        batch_op.drop_constraint("uq_products_slug", type_="unique")
        batch_op.drop_constraint("fk_products_subcategory", type_="foreignkey")
        batch_op.drop_constraint("fk_products_vendor", type_="foreignkey")
        batch_op.alter_column("base_price", new_column_name="price")
        batch_op.drop_column("meta_description")
        batch_op.drop_column("meta_title")
        batch_op.drop_column("tax_rate")
        batch_op.drop_column("visibility")
        batch_op.drop_column("status")
        batch_op.drop_column("thumbnail_url")
        batch_op.drop_column("slug")
        batch_op.drop_column("subcategory_id")
        batch_op.drop_column("vendor_id")

    op.drop_index("ix_subcategories_id", table_name="subcategories")
    op.drop_table("subcategories")
    op.drop_index("ix_categories_id", table_name="categories")
    op.drop_table("categories")
