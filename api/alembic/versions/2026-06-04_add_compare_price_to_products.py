"""add_compare_price_to_products

Revision ID: 0c08628c8c9c
Revises: 31aa00da8859
Create Date: 2026-06-04 11:35:08.766788

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '0c08628c8c9c'
down_revision: Union[str, Sequence[str], None] = '31aa00da8859'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    with op.batch_alter_table('products', schema=None) as batch_op:
        batch_op.add_column(sa.Column('compare_price', sa.Numeric(precision=12, scale=2), nullable=True, comment='Original/compare price before discount'))


def downgrade() -> None:
    """Downgrade schema."""
    with op.batch_alter_table('products', schema=None) as batch_op:
        batch_op.drop_column('compare_price')
