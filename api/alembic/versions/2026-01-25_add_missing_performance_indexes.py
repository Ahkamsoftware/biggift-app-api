"""add_missing_performance_indexes

Revision ID: e0d0f682a367
Revises: 58c8ac1402f5
Create Date: 2026-01-25 10:54:39.586852

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "e0d0f682a367"
down_revision: Union[str, Sequence[str], None] = "58c8ac1402f5"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    # Order Items indexes
    op.create_index(
        "ix_order_items_product_id", "order_items", ["product_id"], unique=False
    )

    # Order Customizations indexes
    op.create_index(
        "ix_order_customizations_order_item_id",
        "order_customizations",
        ["order_item_id"],
        unique=False,
    )

    # Order Payment Refunds indexes
    op.create_index(
        "ix_order_payment_refunds_wallet_ledger_id",
        "order_payment_refunds",
        ["wallet_ledger_id"],
        unique=False,
    )

    # Users indexes
    op.create_index("ix_users_status", "users", ["status"], unique=False)
    op.create_index("ix_users_user_type", "users", ["user_type"], unique=False)

    # Ledger Entries indexes
    op.create_index(
        "ix_ledger_entries_created_by", "ledger_entries", ["created_by"], unique=False
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_index("ix_ledger_entries_created_by", table_name="ledger_entries")
    op.drop_index("ix_users_user_type", table_name="users")
    op.drop_index("ix_users_status", table_name="users")
    op.drop_index(
        "ix_order_payment_refunds_wallet_ledger_id", table_name="order_payment_refunds"
    )
    op.drop_index(
        "ix_order_customizations_order_item_id", table_name="order_customizations"
    )
    op.drop_index("ix_order_items_product_id", table_name="order_items")
