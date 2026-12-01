"""add email logging tables for notification system

Revision ID: add_email_logging_001
Revises: make_password_nullable_001
Create Date: 2026-02-27 14:45:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


# revision identifiers, used by Alembic.
revision: str = 'add_email_logging_001'
down_revision: Union[str, Sequence[str], None] = 'make_password_nullable_001'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """
    Create email logging tables for email notification system observability.
    
    Tables:
    - email_logs: Individual email delivery tracking
    - email_delivery_metrics: Aggregated stats for monitoring
    """
    
    # 1. Create email_logs table
    op.create_table(
        'email_logs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('email_id', sa.String(length=100), nullable=False, comment='Resend email ID or generated ID'),
        sa.Column('batch_id', sa.String(length=100), nullable=True, comment='Batch ID for bulk sends'),
        
        # Recipient Information
        sa.Column('recipient_email', sa.String(length=255), nullable=False, comment='Recipient email address'),
        sa.Column('recipient_user_id', sa.Integer(), nullable=True, comment='User ID if recipient is a user'),
        
        # Email Content Metadata
        sa.Column('subject', sa.String(length=998), nullable=False, comment='Email subject line'),
        sa.Column('email_type', sa.String(length=50), nullable=False, comment='Email type: employee_invite, password_reset, etc.'),
        
        # Delivery Status
        sa.Column('status', sa.String(length=20), nullable=False, comment='Delivery status: pending, sent, failed, queued'),
        
        # Test Mode Tracking
        sa.Column('is_test_mode', sa.Boolean(), nullable=False, server_default='false', comment='Whether email was sent in test mode'),
        sa.Column('original_recipient_email', sa.String(length=255), nullable=True, comment='Original recipient if sent in test mode'),
        sa.Column('test_recipient_email', sa.String(length=255), nullable=True, comment='Test recipient if sent in test mode'),
        
        # Provider Response
        sa.Column('provider_response', postgresql.JSON(astext_type=sa.Text()), nullable=True, comment='Raw response from email provider'),
        
        # Error Tracking
        sa.Column('error_message', sa.Text(), nullable=True, comment='Error message if delivery failed'),
        sa.Column('retry_count', sa.Integer(), nullable=False, server_default='0', comment='Number of retry attempts'),
        
        # Metadata
        sa.Column('email_metadata', postgresql.JSON(astext_type=sa.Text()), nullable=True, comment='Additional metadata (vendor_id, tags, etc.)'),
        
        # Timestamps
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False, comment='Log creation timestamp'),
        sa.Column('sent_at', sa.DateTime(timezone=True), nullable=True, comment='Actual send timestamp'),
        
        # Constraints
        sa.ForeignKeyConstraint(['recipient_user_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id'),
    )
    
    # Create indexes for email_logs
    op.create_index('ix_email_logs_id', 'email_logs', ['id'], unique=False)
    op.create_index('ix_email_logs_email_id', 'email_logs', ['email_id'], unique=False)
    op.create_index('ix_email_logs_batch_id', 'email_logs', ['batch_id'], unique=False)
    op.create_index('ix_email_logs_recipient_email', 'email_logs', ['recipient_email'], unique=False)
    op.create_index('ix_email_logs_recipient_user_id', 'email_logs', ['recipient_user_id'], unique=False)
    op.create_index('ix_email_logs_email_type', 'email_logs', ['email_type'], unique=False)
    op.create_index('ix_email_logs_status', 'email_logs', ['status'], unique=False)
    op.create_index('ix_email_logs_is_test_mode', 'email_logs', ['is_test_mode'], unique=False)
    op.create_index('ix_email_logs_created_at', 'email_logs', ['created_at'], unique=False)
    
    # Composite indexes for common queries
    op.create_index('ix_email_logs_type_status', 'email_logs', ['email_type', 'status'], unique=False)
    op.create_index('ix_email_logs_user_type', 'email_logs', ['recipient_user_id', 'email_type'], unique=False)
    op.create_index('ix_email_logs_batch_status', 'email_logs', ['batch_id', 'status'], unique=False)
    
    # 2. Create email_delivery_metrics table
    op.create_table(
        'email_delivery_metrics',
        sa.Column('id', sa.Integer(), nullable=False),
        
        # Time Window
        sa.Column('period_start', sa.DateTime(timezone=True), nullable=False, comment='Start of aggregation period'),
        sa.Column('period_end', sa.DateTime(timezone=True), nullable=False, comment='End of aggregation period'),
        sa.Column('granularity', sa.String(length=20), nullable=False, comment='hourly, daily, weekly'),
        
        # Email Type
        sa.Column('email_type', sa.String(length=50), nullable=False, comment='Email type being tracked'),
        
        # Metrics
        sa.Column('total_sent', sa.Integer(), nullable=False, server_default='0', comment='Total emails sent'),
        sa.Column('total_failed', sa.Integer(), nullable=False, server_default='0', comment='Total emails failed'),
        sa.Column('total_queued', sa.Integer(), nullable=False, server_default='0', comment='Total emails queued'),
        
        # Performance
        sa.Column('avg_delivery_time_ms', sa.Integer(), nullable=True, comment='Average delivery time in milliseconds'),
        
        # Test Mode Stats
        sa.Column('test_mode_count', sa.Integer(), nullable=False, server_default='0', comment='Test mode emails count'),
        
        # Timestamps
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        
        sa.PrimaryKeyConstraint('id'),
    )
    
    # Create indexes for email_delivery_metrics
    op.create_index('ix_email_delivery_metrics_period_start', 'email_delivery_metrics', ['period_start'], unique=False)
    op.create_index('ix_email_delivery_metrics_email_type', 'email_delivery_metrics', ['email_type'], unique=False)
    op.create_index('ix_metrics_period_type', 'email_delivery_metrics', ['period_start', 'email_type'], unique=False)


def downgrade() -> None:
    """Remove email logging tables."""
    
    # Drop email_delivery_metrics table
    op.drop_index('ix_metrics_period_type', table_name='email_delivery_metrics')
    op.drop_index('ix_email_delivery_metrics_email_type', table_name='email_delivery_metrics')
    op.drop_index('ix_email_delivery_metrics_period_start', table_name='email_delivery_metrics')
    op.drop_table('email_delivery_metrics')
    
    # Drop email_logs table
    op.drop_index('ix_email_logs_batch_status', table_name='email_logs')
    op.drop_index('ix_email_logs_user_type', table_name='email_logs')
    op.drop_index('ix_email_logs_type_status', table_name='email_logs')
    op.drop_index('ix_email_logs_created_at', table_name='email_logs')
    op.drop_index('ix_email_logs_is_test_mode', table_name='email_logs')
    op.drop_index('ix_email_logs_status', table_name='email_logs')
    op.drop_index('ix_email_logs_email_type', table_name='email_logs')
    op.drop_index('ix_email_logs_recipient_user_id', table_name='email_logs')
    op.drop_index('ix_email_logs_recipient_email', table_name='email_logs')
    op.drop_index('ix_email_logs_batch_id', table_name='email_logs')
    op.drop_index('ix_email_logs_email_id', table_name='email_logs')
    op.drop_index('ix_email_logs_id', table_name='email_logs')
    op.drop_table('email_logs')

