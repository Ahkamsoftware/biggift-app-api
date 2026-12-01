"""fix missing notification_log fields

Revision ID: fix_log_fields
Revises: add_channel_to_notification_logs
Create Date: 2026-03-26 21:20:00

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'fix_log_fields'
down_revision = 'add_channel_to_notification_logs'
branch_labels = None
depends_on = None


def upgrade() -> None:
    conn = op.get_bind()
    
    # List of columns to check/add
    # provider_message_id, is_read, read_at
    
    if conn.engine.name == 'postgresql':
        op.add_column('notification_logs', sa.Column('provider_message_id', sa.String(length=255), nullable=True))
        op.add_column('notification_logs', sa.Column('is_read', sa.Boolean(), server_default='false', nullable=False))
        op.add_column('notification_logs', sa.Column('read_at', sa.DateTime(), nullable=True))
        op.create_index(op.f('ix_notification_logs_is_read'), 'notification_logs', ['is_read'], unique=False)
    else:
        # SQLite
        with op.batch_alter_table('notification_logs') as batch_op:
            batch_op.add_column(sa.Column('provider_message_id', sa.String(length=255), nullable=True))
            batch_op.add_column(sa.Column('is_read', sa.Boolean(), server_default='false', nullable=False))
            batch_op.add_column(sa.Column('read_at', sa.DateTime(), nullable=True))
            batch_op.create_index(op.f('ix_notification_logs_is_read'), ['is_read'], unique=False)


def downgrade() -> None:
    conn = op.get_bind()
    if conn.engine.name == 'postgresql':
        op.drop_index(op.f('ix_notification_logs_is_read'), table_name='notification_logs')
        op.drop_column('notification_logs', 'read_at')
        op.drop_column('notification_logs', 'is_read')
        op.drop_column('notification_logs', 'provider_message_id')
    else:
        with op.batch_alter_table('notification_logs') as batch_op:
            batch_op.drop_index(op.f('ix_notification_logs_is_read'))
            batch_op.drop_column('read_at')
            batch_op.drop_column('is_read')
            batch_op.drop_column('provider_message_id')
