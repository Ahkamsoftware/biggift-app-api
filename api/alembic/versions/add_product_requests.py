"""Add product requests table

Revision ID: add_product_requests
Revises: add_banners_table
Create Date: 2026-02-10 20:30:00.000000

"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = "add_product_requests"
down_revision = "add_banners_table"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Create Enum type first
    # Check if type exists (postgres specific usually, but safe to try/catch or just create if not exists logic in SQL)
    # But Alembic standard way:
    # sa.Enum(name='requeststatus').create(op.get_bind())

    op.create_table(
        "product_requests",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("vendor_id", sa.Integer(), nullable=False),
        sa.Column("requester_id", sa.Integer(), nullable=False),
        sa.Column("product_name", sa.String(length=200), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("category_id", sa.Integer(), nullable=True),
        sa.Column("expected_price", sa.Numeric(precision=10, scale=2), nullable=True),
        sa.Column("reference_images", sa.JSON(), nullable=True),
        sa.Column(
            "status",
            sa.Enum(
                "PENDING",
                "APPROVED",
                "REJECTED",
                "CLARIFICATION_NEEDED",
                name="requeststatus",
            ),
            nullable=False,
        ),
        sa.Column("admin_comments", sa.Text(), nullable=True),
        sa.Column("created_product_id", sa.Integer(), nullable=True),
        sa.Column(
            "created_at", sa.DateTime(), server_default=sa.text("now()"), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(), server_default=sa.text("now()"), nullable=False
        ),
        sa.Column("reviewed_at", sa.DateTime(), nullable=True),
        sa.Column("reviewed_by_id", sa.Integer(), nullable=True),
        sa.PrimaryKeyConstraint("id"),
        sa.ForeignKeyConstraint(
            ["vendor_id"],
            ["vendors.id"],
        ),
        sa.ForeignKeyConstraint(
            ["requester_id"],
            ["users.id"],
        ),
        sa.ForeignKeyConstraint(
            ["category_id"],
            ["categories.id"],
        ),
        sa.ForeignKeyConstraint(
            ["created_product_id"],
            ["products.id"],
        ),
        sa.ForeignKeyConstraint(
            ["reviewed_by_id"],
            ["users.id"],
        ),
    )
    op.create_index(
        op.f("ix_product_requests_id"), "product_requests", ["id"], unique=False
    )
    op.create_index(
        op.f("ix_product_requests_vendor_id"),
        "product_requests",
        ["vendor_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_product_requests_status"), "product_requests", ["status"], unique=False
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_product_requests_status"), table_name="product_requests")
    op.drop_index(op.f("ix_product_requests_vendor_id"), table_name="product_requests")
    op.drop_index(op.f("ix_product_requests_id"), table_name="product_requests")
    op.drop_table("product_requests")
    # Drop Enum type
    sa.Enum(name="requeststatus").drop(op.get_bind())
