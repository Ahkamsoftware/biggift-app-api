"""add_employee_invites_and_bulk_upload_tables

Revision ID: add_employee_invites_001
Revises: aec953a56dcc
Create Date: 2026-02-25 12:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


# revision identifiers, used by Alembic.
revision: str = 'add_employee_invites_001'
down_revision: Union[str, Sequence[str], None] = 'aec953a56dcc'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema - Add employee invites and bulk upload tracking tables."""
    
    # 1. Add INVITE_SENT to UserStatus enum (if using PostgreSQL enum)
    # Note: Adjust based on your enum implementation
    # op.execute("ALTER TYPE userstatus ADD VALUE IF NOT EXISTS 'INVITE_SENT'")
    
    # 2. Create employee_invites table
    op.create_table(
        'employee_invites',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('employee_id', sa.Integer(), nullable=False),
        sa.Column('token_hash', sa.String(length=64), nullable=False),
        sa.Column('expires_at', sa.DateTime(), nullable=False),
        sa.Column('is_used', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('used_at', sa.DateTime(), nullable=True),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['employee_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ),
        sa.PrimaryKeyConstraint('id'),
    )
    
    # Create indexes for employee_invites
    op.create_index('ix_employee_invites_id', 'employee_invites', ['id'], unique=False)
    op.create_index('ix_employee_invites_employee_id', 'employee_invites', ['employee_id'], unique=False)
    op.create_index('ix_employee_invites_token_hash', 'employee_invites', ['token_hash'], unique=True)
    
    # 3. Create bulk_upload_batches table
    op.create_table(
        'bulk_upload_batches',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('batch_id', sa.String(length=100), nullable=False),
        sa.Column('vendor_id', sa.Integer(), nullable=False),
        sa.Column('uploaded_by_id', sa.Integer(), nullable=False),
        sa.Column('filename', sa.String(length=255), nullable=False),
        sa.Column('total_rows', sa.Integer(), nullable=False),
        sa.Column('successful_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('failed_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('skipped_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('status', sa.String(length=50), nullable=False, server_default='processing'),
        sa.Column('error_details', postgresql.JSON(astext_type=sa.Text()), nullable=True),
        sa.Column('processing_time_ms', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.Column('completed_at', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['vendor_id'], ['vendors.id'], ondelete='RESTRICT'),
        sa.ForeignKeyConstraint(['uploaded_by_id'], ['users.id'], ondelete='RESTRICT'),
        sa.PrimaryKeyConstraint('id'),
    )
    
    # Create indexes for bulk_upload_batches
    op.create_index('ix_bulk_upload_batches_id', 'bulk_upload_batches', ['id'], unique=False)
    op.create_index('ix_bulk_upload_batches_batch_id', 'bulk_upload_batches', ['batch_id'], unique=True)
    op.create_index('ix_bulk_upload_batches_vendor_id', 'bulk_upload_batches', ['vendor_id'], unique=False)


def downgrade() -> None:
    """Downgrade schema - Remove employee invites and bulk upload tables."""
    
    # Drop bulk_upload_batches table
    op.drop_index('ix_bulk_upload_batches_vendor_id', table_name='bulk_upload_batches')
    op.drop_index('ix_bulk_upload_batches_batch_id', table_name='bulk_upload_batches')
    op.drop_index('ix_bulk_upload_batches_id', table_name='bulk_upload_batches')
    op.drop_table('bulk_upload_batches')
    
    # Drop employee_invites table
    op.drop_index('ix_employee_invites_token_hash', table_name='employee_invites')
    op.drop_index('ix_employee_invites_employee_id', table_name='employee_invites')
    op.drop_index('ix_employee_invites_id', table_name='employee_invites')
    op.drop_table('employee_invites')
    
    # Note: INVITE_SENT enum value removal requires manual intervention
    # PostgreSQL does not support removing enum values automatically
