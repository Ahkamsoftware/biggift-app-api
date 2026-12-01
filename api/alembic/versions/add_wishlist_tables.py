"""Add wishlist tables

Revision ID: add_wishlist_tables
Revises: add_stock_reservations
Create Date: 2026-02-10 21:10:00.000000

"""

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "add_wishlist_tables"
down_revision = "add_stock_reservations"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Create wishlists table
    op.create_table(
        "wishlists",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(length=100), nullable=False),
        sa.Column("is_public", sa.Boolean(), nullable=False),
        sa.Column(
            "created_at", sa.DateTime(), server_default=sa.text("now()"), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(), server_default=sa.text("now()"), nullable=False
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["users.id"],
        ),
    )
    op.create_index(op.f("ix_wishlists_id"), "wishlists", ["id"], unique=False)
    op.create_index(
        op.f("ix_wishlists_user_id"), "wishlists", ["user_id"], unique=False
    )

    # Create wishlist_items table
    op.create_table(
        "wishlist_items",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("wishlist_id", sa.Integer(), nullable=False),
        sa.Column("product_id", sa.Integer(), nullable=False),
        sa.Column("variant_id", sa.Integer(), nullable=True),
        sa.Column(
            "added_at", sa.DateTime(), server_default=sa.text("now()"), nullable=False
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.ForeignKeyConstraint(
            ["product_id"],
            ["products.id"],
        ),
        sa.ForeignKeyConstraint(
            ["variant_id"],
            ["product_variants.id"],
        ),
        sa.ForeignKeyConstraint(
            ["wishlist_id"],
            ["wishlists.id"],
        ),
        sa.UniqueConstraint(
            "wishlist_id", "product_id", "variant_id", name="uq_wishlist_item"
        ),
    )
    op.create_index(
        op.f("ix_wishlist_items_id"), "wishlist_items", ["id"], unique=False
    )
    op.create_index(
        op.f("ix_wishlist_items_product_id"),
        "wishlist_items",
        ["product_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_wishlist_items_wishlist_id"),
        "wishlist_items",
        ["wishlist_id"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_wishlist_items_wishlist_id"), table_name="wishlist_items")
    op.drop_index(op.f("ix_wishlist_items_product_id"), table_name="wishlist_items")
    op.drop_index(op.f("ix_wishlist_items_id"), table_name="wishlist_items")
    op.drop_table("wishlist_items")
    op.drop_index(op.f("ix_wishlists_user_id"), table_name="wishlists")
    op.drop_index(op.f("ix_wishlists_id"), table_name="wishlists")
    op.drop_table("wishlists")
