"""fix notification_logs schema v2

Revision ID: fix_notification_logs_v2
Revises: 6e1328a7fb52
Create Date: 2026-03-23 15:30:00

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.engine.reflection import Inspector

# revision identifiers, used by Alembic.
revision: str = 'fix_notification_logs_v2'
down_revision: Union[str, Sequence[str], None] = '6e1328a7fb52'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    conn = op.get_bind()
    inspector = Inspector.from_engine(conn)
    tables = inspector.get_table_names()

    # 1. Ensure 'events' table exists
    if 'events' not in tables:
        op.create_table(
            "events",
            sa.Column("id", sa.String(length=50), nullable=False),
            sa.Column("event_type", sa.String(length=100), nullable=False),
            sa.Column("source_module", sa.String(length=50), nullable=False),
            sa.Column("vendor_id", sa.Integer(), nullable=True),
            sa.Column("actor_id", sa.Integer(), nullable=True),
            sa.Column("actor_type", sa.String(length=20), nullable=False, server_default="USER"),
            sa.Column("payload", sa.JSON(), nullable=False),
            sa.Column("status", sa.String(length=20), nullable=False, server_default="PENDING"),
            sa.Column("processing_attempts", sa.Integer(), nullable=False, server_default="0"),
            sa.Column("last_error", sa.Text(), nullable=True),
            sa.Column("created_at", sa.DateTime(), server_default=sa.text("now()"), nullable=False),
            sa.Column("processed_at", sa.DateTime(), nullable=True),
            sa.Column("next_retry_at", sa.DateTime(), nullable=True),
            sa.PrimaryKeyConstraint("id"),
        )
        op.create_index(op.f("ix_events_event_type"), "events", ["event_type"], unique=False)
        op.create_index(op.f("ix_events_status"), "events", ["status"], unique=False)

    # 2. Fix notification_logs table (add missing columns)
    columns = [c['name'] for c in inspector.get_columns('notification_logs')]
    
    if 'event_id' not in columns:
        op.add_column('notification_logs', sa.Column('event_id', sa.String(length=50), nullable=True))
        op.create_foreign_key(
            'fk_notification_logs_event_id', 
            'notification_logs', 'events', 
            ['event_id'], ['id']
        )
        op.create_index(op.f('ix_notification_logs_event_id'), 'notification_logs', ['event_id'], unique=False)

    # Add missing recipient_email if missing (some old migrations used 'recipient')
    if 'recipient_email' not in columns:
        op.add_column('notification_logs', sa.Column('recipient_email', sa.String(length=255), nullable=True))


def downgrade() -> None:
    """Downgrade schema (Optional/Safe)."""
    # Defensive: don't necessarily drop if it was there before, but for this fix it's ok
    op.drop_column('notification_logs', 'recipient_email')
    op.drop_column('notification_logs', 'event_id')
