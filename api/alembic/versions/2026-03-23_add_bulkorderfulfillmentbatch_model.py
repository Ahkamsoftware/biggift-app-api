"""add BulkOrderFulfillmentBatch model

Revision ID: 61468d12f641
Revises: 770cf3fe7302
Create Date: 2026-03-23 12:12:18.582720

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '61468d12f641'
down_revision: Union[str, Sequence[str], None] = '770cf3fe7302'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.create_table(
        'bulk_order_fulfillment_batches',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('batch_id', sa.String(length=50), nullable=False),
        sa.Column('vendor_id', sa.Integer(), nullable=False),
        sa.Column('uploaded_by_id', sa.Integer(), nullable=False),
        sa.Column('filename', sa.String(length=255), nullable=False),
        sa.Column('total_rows', sa.Integer(), nullable=False),
        sa.Column('successful_count', sa.Integer(), nullable=False),
        sa.Column('failed_count', sa.Integer(), nullable=False),
        sa.Column('status', sa.String(length=20), nullable=False),
        sa.Column('error_details', sa.JSON(), nullable=True),
        sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.Column('completed_at', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['uploaded_by_id'], ['users.id'], ),
        sa.ForeignKeyConstraint(['vendor_id'], ['vendors.id'], ),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_bulk_order_fulfillment_batches_batch_id'), 'bulk_order_fulfillment_batches', ['batch_id'], unique=True)
    op.create_index(op.f('ix_bulk_order_fulfillment_batches_id'), 'bulk_order_fulfillment_batches', ['id'], unique=False)
    op.create_index(op.f('ix_bulk_order_fulfillment_batches_vendor_id'), 'bulk_order_fulfillment_batches', ['vendor_id'], unique=False)


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_index(op.f('ix_bulk_order_fulfillment_batches_vendor_id'), table_name='bulk_order_fulfillment_batches')
    op.drop_index(op.f('ix_bulk_order_fulfillment_batches_id'), table_name='bulk_order_fulfillment_batches')
    op.drop_index(op.f('ix_bulk_order_fulfillment_batches_batch_id'), table_name='bulk_order_fulfillment_batches')
    op.drop_table('bulk_order_fulfillment_batches')
