"""add channel to notification logs

Revision ID: add_channel_to_notification_logs
Revises: fix_notification_logs_v2
Create Date: 2026-03-26 21:10:00

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'add_channel_to_notification_logs'
down_revision = 'fix_notification_logs_v2'
branch_labels = None
depends_on = None


def upgrade() -> None:
    conn = op.get_bind()
    
    if conn.engine.name == 'postgresql':
        # 1. Create NotificationChannel ENUM (PostgreSQL only)
        op.execute("""
            DO $$ BEGIN
                CREATE TYPE notificationchannel AS ENUM ('EMAIL', 'SMS', 'PUSH', 'IN_APP');
            EXCEPTION
                WHEN duplicate_object THEN null;
            END $$;
        """)
        
        # 2. Add channel column to notification_logs
        op.add_column('notification_logs', 
            sa.Column('channel', 
                sa.Enum('EMAIL', 'SMS', 'PUSH', 'IN_APP', name='notificationchannel', create_type=False), 
                server_default='EMAIL', 
                nullable=False
            )
        )
    else:
        # SQLite or other dialects: use batch_alter_table and a String column
        with op.batch_alter_table('notification_logs') as batch_op:
            batch_op.add_column(
                sa.Column('channel', sa.String(length=20), server_default='EMAIL', nullable=False)
            )


def downgrade() -> None:
    conn = op.get_bind()
    if conn.engine.name == 'postgresql':
        op.drop_column('notification_logs', 'channel')
    else:
        with op.batch_alter_table('notification_logs') as batch_op:
            batch_op.drop_column('channel')
