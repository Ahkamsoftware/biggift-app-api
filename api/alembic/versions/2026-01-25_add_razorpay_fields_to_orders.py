"""add_razorpay_fields_to_orders

Revision ID: 632a849bfd3b
Revises: f86398363cf4
Create Date: 2026-01-25 18:52:57.518845

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "632a849bfd3b"
down_revision: Union[str, Sequence[str], None] = "f86398363cf4"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    with op.batch_alter_table("orders", schema=None) as batch_op:
        batch_op.add_column(
            sa.Column("razorpay_order_id", sa.String(length=100), nullable=True)
        )
        batch_op.add_column(
            sa.Column("razorpay_payment_id", sa.String(length=100), nullable=True)
        )
        batch_op.create_index(
            batch_op.f("ix_orders_razorpay_order_id"),
            ["razorpay_order_id"],
            unique=True,
        )
        batch_op.create_index(
            batch_op.f("ix_orders_razorpay_payment_id"),
            ["razorpay_payment_id"],
            unique=True,
        )


def downgrade() -> None:
    """Downgrade schema."""
    with op.batch_alter_table("orders", schema=None) as batch_op:
        batch_op.drop_index(batch_op.f("ix_orders_razorpay_payment_id"))
        batch_op.drop_index(batch_op.f("ix_orders_razorpay_order_id"))
        batch_op.drop_column("razorpay_payment_id")
        batch_op.drop_column("razorpay_order_id")
