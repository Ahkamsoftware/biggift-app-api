"""Create order management tables

Revision ID: 2026_01_25_order_system
Revises: 2026_01_25_wallet_ledger
Create Date: 2026-01-25 08:15:00.000000

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "2026_01_25_order_system"
down_revision: Union[str, Sequence[str], None] = "2026_01_25_products"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create order management tables."""
    # Enum handling: For SQLite we treat them as Strings.

    # Create orders table
    op.create_table(
        "orders",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("order_number", sa.String(length=50), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("vendor_id", sa.Integer(), nullable=True),
        sa.Column(
            "status", sa.String(length=50), nullable=False, server_default="DRAFT"
        ),
        sa.Column("payment_method", sa.String(length=50), nullable=False),
        sa.Column(
            "payment_status",
            sa.String(length=50),
            nullable=False,
            server_default="PENDING",
        ),
        sa.Column(
            "subtotal_amount",
            sa.Numeric(precision=12, scale=2),
            nullable=False,
            server_default="0",
        ),
        sa.Column(
            "tax_amount",
            sa.Numeric(precision=12, scale=2),
            nullable=False,
            server_default="0",
        ),
        sa.Column(
            "shipping_amount",
            sa.Numeric(precision=12, scale=2),
            nullable=False,
            server_default="0",
        ),
        sa.Column(
            "discount_amount",
            sa.Numeric(precision=12, scale=2),
            nullable=False,
            server_default="0",
        ),
        sa.Column(
            "total_amount",
            sa.Numeric(precision=12, scale=2),
            nullable=False,
            server_default="0",
        ),
        sa.Column(
            "has_customization", sa.Boolean(), nullable=False, server_default="false"
        ),
        sa.Column(
            "customization_approval_status",
            sa.String(length=50),
            nullable=False,
            server_default="NOT_REQUIRED",
        ),
        sa.Column("customization_approved_by_user_id", sa.Integer(), nullable=True),
        sa.Column("customization_approved_at", sa.DateTime(), nullable=True),
        sa.Column("customization_rejection_reason", sa.Text(), nullable=True),
        sa.Column(
            "delivery_status",
            sa.String(length=50),
            nullable=False,
            server_default="NOT_DISPATCHED",
        ),
        sa.Column("expected_delivery_date", sa.DateTime(), nullable=True),
        sa.Column("actual_delivery_date", sa.DateTime(), nullable=True),
        sa.Column("shipping_address_line1", sa.String(length=255), nullable=False),
        sa.Column("shipping_address_line2", sa.String(length=255), nullable=True),
        sa.Column("shipping_city", sa.String(length=100), nullable=False),
        sa.Column("shipping_state", sa.String(length=100), nullable=False),
        sa.Column("shipping_pincode", sa.String(length=20), nullable=False),
        sa.Column(
            "shipping_country",
            sa.String(length=100),
            nullable=False,
            server_default="India",
        ),
        sa.Column("shipping_phone", sa.String(length=20), nullable=False),
        sa.Column("is_refunded", sa.Boolean(), nullable=False, server_default="false"),
        sa.Column(
            "refund_amount",
            sa.Numeric(precision=12, scale=2),
            nullable=False,
            server_default="0",
        ),
        sa.Column("refund_reason", sa.String(length=50), nullable=True),
        sa.Column("refunded_at", sa.DateTime(), nullable=True),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("metadata", sa.JSON(), nullable=True),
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
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["vendor_id"], ["vendors.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(
            ["customization_approved_by_user_id"], ["users.id"], ondelete="SET NULL"
        ),
        sa.PrimaryKeyConstraint("id"),
    )

    # Create indexes for orders
    op.create_index("ix_orders_id", "orders", ["id"])
    op.create_index("ix_orders_order_number", "orders", ["order_number"], unique=True)
    op.create_index("ix_orders_user_id", "orders", ["user_id"])
    op.create_index("ix_orders_vendor_id", "orders", ["vendor_id"])
    op.create_index("ix_orders_status", "orders", ["status"])
    op.create_index("ix_orders_created_at", "orders", ["created_at"])
    op.create_index("ix_orders_vendor_status", "orders", ["vendor_id", "status"])
    op.create_index("ix_orders_user_status", "orders", ["user_id", "status"])

    # Create order_items table
    op.create_table(
        "order_items",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("order_id", sa.Integer(), nullable=False),
        sa.Column("product_id", sa.Integer(), nullable=False),
        sa.Column("product_name", sa.String(length=255), nullable=False),
        sa.Column("product_sku", sa.String(length=100), nullable=False),
        sa.Column("quantity", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("unit_price", sa.Numeric(precision=12, scale=2), nullable=False),
        sa.Column("total_price", sa.Numeric(precision=12, scale=2), nullable=False),
        sa.Column(
            "is_customizable", sa.Boolean(), nullable=False, server_default="false"
        ),
        sa.Column("metadata", sa.JSON(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["order_id"], ["orders.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["product_id"], ["products.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
    )

    op.create_index("ix_order_items_id", "order_items", ["id"])
    op.create_index("ix_order_items_order_id", "order_items", ["order_id"])

    # Create order_customizations table
    op.create_table(
        "order_customizations",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("order_id", sa.Integer(), nullable=False),
        sa.Column("order_item_id", sa.Integer(), nullable=False),
        sa.Column(
            "customization_fields",
            sa.JSON(),
            nullable=False,
        ),
        sa.Column("uploaded_files", sa.JSON(), nullable=True),
        sa.Column(
            "approval_status",
            sa.String(length=50),
            nullable=False,
            server_default="PENDING",
        ),
        sa.Column("approved_by_user_id", sa.Integer(), nullable=True),
        sa.Column("approved_at", sa.DateTime(), nullable=True),
        sa.Column("rejection_reason", sa.Text(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.Column("frozen_at", sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(["order_id"], ["orders.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(
            ["order_item_id"], ["order_items.id"], ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(
            ["approved_by_user_id"], ["users.id"], ondelete="SET NULL"
        ),
        sa.PrimaryKeyConstraint("id"),
    )

    op.create_index("ix_order_customizations_id", "order_customizations", ["id"])
    op.create_index(
        "ix_order_customizations_order_id", "order_customizations", ["order_id"]
    )

    # Create order_state_history table
    op.create_table(
        "order_state_history",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("order_id", sa.Integer(), nullable=False),
        sa.Column("from_status", sa.String(length=50), nullable=True),
        sa.Column("to_status", sa.String(length=50), nullable=False),
        sa.Column("changed_by_user_id", sa.Integer(), nullable=False),
        sa.Column("reason", sa.Text(), nullable=True),
        sa.Column("metadata", sa.JSON(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["order_id"], ["orders.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(
            ["changed_by_user_id"], ["users.id"], ondelete="RESTRICT"
        ),
        sa.PrimaryKeyConstraint("id"),
    )

    op.create_index("ix_order_state_history_id", "order_state_history", ["id"])
    op.create_index(
        "ix_order_state_history_order_id", "order_state_history", ["order_id"]
    )
    op.create_index(
        "ix_order_state_history_created_at", "order_state_history", ["created_at"]
    )
    op.create_index(
        "ix_order_state_history_order_created",
        "order_state_history",
        ["order_id", "created_at"],
    )

    # Create order_delivery_extensions table
    op.create_table(
        "order_delivery_extensions",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("order_id", sa.Integer(), nullable=False),
        sa.Column("original_delivery_date", sa.DateTime(), nullable=False),
        sa.Column("new_delivery_date", sa.DateTime(), nullable=False),
        sa.Column("extension_days", sa.Integer(), nullable=False),
        sa.Column("requested_by_user_id", sa.Integer(), nullable=False),
        sa.Column("reason", sa.Text(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["order_id"], ["orders.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(
            ["requested_by_user_id"], ["users.id"], ondelete="RESTRICT"
        ),
        sa.PrimaryKeyConstraint("id"),
    )

    op.create_index(
        "ix_order_delivery_extensions_id", "order_delivery_extensions", ["id"]
    )
    op.create_index(
        "ix_order_delivery_extensions_order_id",
        "order_delivery_extensions",
        ["order_id"],
    )

    # Create order_payment_refunds table
    op.create_table(
        "order_payment_refunds",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("order_id", sa.Integer(), nullable=False),
        sa.Column("refund_amount", sa.Numeric(precision=12, scale=2), nullable=False),
        sa.Column("refund_reason", sa.String(length=50), nullable=False),
        sa.Column("payment_method", sa.String(length=50), nullable=False),
        sa.Column("wallet_ledger_id", sa.Integer(), nullable=True),
        sa.Column("razorpay_refund_id", sa.String(length=100), nullable=True),
        sa.Column(
            "refund_status",
            sa.String(length=50),
            nullable=False,
            server_default="PENDING",
        ),
        sa.Column("processed_by_user_id", sa.Integer(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.Column("processed_at", sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(["order_id"], ["orders.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(
            ["wallet_ledger_id"], ["ledger_entries.id"], ondelete="SET NULL"
        ),
        sa.ForeignKeyConstraint(
            ["processed_by_user_id"], ["users.id"], ondelete="RESTRICT"
        ),
        sa.PrimaryKeyConstraint("id"),
    )

    op.create_index("ix_order_payment_refunds_id", "order_payment_refunds", ["id"])
    op.create_index(
        "ix_order_payment_refunds_order_id", "order_payment_refunds", ["order_id"]
    )


def downgrade() -> None:
    """Drop order management tables."""

    # Drop tables
    op.drop_table("order_payment_refunds")
    op.drop_table("order_delivery_extensions")
    op.drop_table("order_state_history")
    op.drop_table("order_customizations")
    op.drop_table("order_items")
    op.drop_table("orders")
