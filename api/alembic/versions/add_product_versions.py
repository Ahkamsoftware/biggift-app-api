"""Add product_versions table for version tracking

Revision ID: add_product_versions
Revises: add_product_images_color_variant
Create Date: 2026-02-10

"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


# revision identifiers, used by Alembic.
revision = "add_product_versions"
down_revision = "add_product_images_color_variant"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Create product_versions table
    op.create_table(
        "product_versions",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("product_id", sa.Integer(), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("snapshot", sa.JSON(), nullable=False),
        sa.Column("changed_by_id", sa.Integer(), nullable=False),
        sa.Column("change_reason", sa.Text(), nullable=True),
        sa.Column(
            "created_at", sa.DateTime(), server_default=sa.text("now()"), nullable=False
        ),
        sa.ForeignKeyConstraint(
            ["product_id"],
            ["products.id"],
        ),
        sa.ForeignKeyConstraint(
            ["changed_by_id"],
            ["users.id"],
        ),
        sa.PrimaryKeyConstraint("id"),
    )

    # Create indexes
    op.create_index(
        op.f("ix_product_versions_id"), "product_versions", ["id"], unique=False
    )
    op.create_index(
        op.f("ix_product_versions_product_id"),
        "product_versions",
        ["product_id"],
        unique=False,
    )

    # Create composite index for product_id + version for faster lookups
    op.create_index(
        "ix_product_versions_product_version",
        "product_versions",
        ["product_id", "version"],
        unique=True,
    )


def downgrade() -> None:
    # Drop indexes
    op.drop_index("ix_product_versions_product_version", table_name="product_versions")
    op.drop_index(op.f("ix_product_versions_product_id"), table_name="product_versions")
    op.drop_index(op.f("ix_product_versions_id"), table_name="product_versions")

    # Drop table
    op.drop_table("product_versions")
