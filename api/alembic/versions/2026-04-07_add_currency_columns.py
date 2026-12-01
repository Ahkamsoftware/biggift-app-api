"""Add currency field to orders and order_items

Revision ID: add_currency_columns
Revises: 0b58e723cc81
Create Date: 2026-04-07 18:42:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'add_currency_columns'
down_revision: Union[str, Sequence[str], None] = '0b58e723cc81'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Adding 'currency' column to 'orders' table
    op.add_column('orders', sa.Column('currency', sa.String(length=3), nullable=False, server_default='INR'))
    
    # Adding 'currency' column to 'order_items' table
    op.add_column('order_items', sa.Column('currency', sa.String(length=3), nullable=False, server_default='INR'))


def downgrade() -> None:
    # Removing 'currency' column from 'order_items' table
    op.drop_column('order_items', 'currency')
    
    # Removing 'currency' column from 'orders' table
    op.drop_column('orders', 'currency')
