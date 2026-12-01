"""add_product_specs_table

Revision ID: c8f346b80900
Revises: c01e1b9760d4
Create Date: 2026-02-16 13:49:48.243979

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'c8f346b80900'
down_revision: Union[str, Sequence[str], None] = 'c01e1b9760d4'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table('product_specs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('product_id', sa.Integer(), nullable=False),
        sa.Column('material', sa.String(length=200), nullable=True),
        sa.Column('dimensions', sa.String(length=200), nullable=True),
        sa.Column('weight', sa.String(length=100), nullable=True),
        sa.Column('features', sa.JSON(), nullable=True),
        sa.Column('specifications', sa.JSON(), nullable=True),
        sa.Column('meta_data', sa.JSON(), nullable=True),
        sa.ForeignKeyConstraint(['product_id'], ['products.id'], ),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('product_id')
    )
    op.create_index(op.f('ix_product_specs_id'), 'product_specs', ['id'], unique=False)
    op.create_index(op.f('ix_product_specs_product_id'), 'product_specs', ['product_id'], unique=False)


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_index(op.f('ix_product_specs_product_id'), table_name='product_specs')
    op.drop_index(op.f('ix_product_specs_id'), table_name='product_specs')
    op.drop_table('product_specs')
