"""Add stock_reservations table

Revision ID: add_stock_reservations
Revises: add_product_versions
Create Date: 2026-02-10 21:00:00.000000

"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = "add_stock_reservations"
down_revision = "add_product_versions"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Create Enum type
    # sa.Enum(name='stockreservationstatus').create(op.get_bind())

    op.create_table(
        "stock_reservations",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("variant_id", sa.Integer(), nullable=False),
        sa.Column("order_id", sa.Integer(), nullable=True),
        sa.Column("quantity", sa.Integer(), nullable=False),
        sa.Column(
            "status",
            sa.Enum(
                "ACTIVE",
                "CONFIRMED",
                "RELEASED",
                "EXPIRED",
                name="stockreservationstatus",
            ),
            nullable=False,
            server_default="ACTIVE",
        ),
        sa.Column("expires_at", sa.DateTime(), nullable=False),
        sa.Column(
            "created_at", sa.DateTime(), server_default=sa.text("now()"), nullable=False
        ),
        sa.ForeignKeyConstraint(
            ["variant_id"],
            ["product_variants.id"],
        ),
        sa.ForeignKeyConstraint(
            ["order_id"],
            ["orders.id"],
        ),
        sa.PrimaryKeyConstraint("id"),
    )

    op.create_index(
        op.f("ix_stock_reservations_id"), "stock_reservations", ["id"], unique=False
    )
    op.create_index(
        op.f("ix_stock_reservations_variant_id"),
        "stock_reservations",
        ["variant_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_stock_reservations_order_id"),
        "stock_reservations",
        ["order_id"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(
        op.f("ix_stock_reservations_order_id"), table_name="stock_reservations"
    )
    op.drop_index(
        op.f("ix_stock_reservations_variant_id"), table_name="stock_reservations"
    )
    op.drop_index(op.f("ix_stock_reservations_id"), table_name="stock_reservations")
    op.drop_table("stock_reservations")
    sa.Enum(name="stockreservationstatus").drop(op.get_bind())
