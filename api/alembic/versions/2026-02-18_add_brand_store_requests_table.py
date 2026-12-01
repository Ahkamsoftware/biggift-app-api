"""add_brand_store_requests_table

Revision ID: 3eb4810d4bd0
Revises: c8f346b80900
Create Date: 2026-02-18 20:20:00.406720

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '3eb4810d4bd0'
down_revision: Union[str, Sequence[str], None] = 'c8f346b80900'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    # Create brand_store_requests table
    op.create_table(
        'brand_store_requests',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('company_name', sa.String(length=200), nullable=False),
        sa.Column('contact_name', sa.String(length=200), nullable=False),
        sa.Column('contact_email', sa.String(length=255), nullable=False),
        sa.Column('contact_phone', sa.String(length=20), nullable=True),
        sa.Column('business_details', sa.Text(), nullable=True),
        sa.Column('status', sa.String(length=20), nullable=False, server_default='PENDING'),
        sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.Column('processed_at', sa.DateTime(), nullable=True),
        sa.Column('processed_by_id', sa.Integer(), nullable=True),
        sa.PrimaryKeyConstraint('id')
    )
    
    # Create indexes
    op.create_index('ix_brand_store_requests_id', 'brand_store_requests', ['id'], unique=False)
    op.create_index('ix_brand_store_requests_contact_email', 'brand_store_requests', ['contact_email'], unique=False)
    op.create_index('ix_brand_store_requests_status', 'brand_store_requests', ['status'], unique=False)


def downgrade() -> None:
    """Downgrade schema."""
    # Drop indexes
    op.drop_index('ix_brand_store_requests_status', table_name='brand_store_requests')
    op.drop_index('ix_brand_store_requests_contact_email', table_name='brand_store_requests')
    op.drop_index('ix_brand_store_requests_id', table_name='brand_store_requests')
    
    # Drop table
    op.drop_table('brand_store_requests')
