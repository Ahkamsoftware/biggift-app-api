"""fix notificationtype enum

Revision ID: fix_notificationtype_enum
Revises: fix_log_fields
Create Date: 2026-03-26 21:30:00

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'fix_notificationtype_enum'
down_revision = 'fix_log_fields'
branch_labels = None
depends_on = None


def upgrade() -> None:
    conn = op.get_bind()
    if conn.engine.name == 'postgresql':
        # Create ENUM if not exists
        op.execute("""
            DO $$ BEGIN
                CREATE TYPE notificationtype AS ENUM ('EMAIL', 'SMS', 'PUSH', 'IN_APP');
            EXCEPTION
                WHEN duplicate_object THEN null;
            END $$;
        """)
        
        # Alter column type to use the enum
        op.execute(
            "ALTER TABLE notification_logs ALTER COLUMN type TYPE notificationtype USING type::notificationtype"
        )
    else:
        pass


def downgrade() -> None:
    conn = op.get_bind()
    if conn.engine.name == 'postgresql':
        op.execute(
            "ALTER TABLE notification_logs ALTER COLUMN type TYPE VARCHAR USING type::VARCHAR"
        )
        op.execute("DROP TYPE IF EXISTS notificationtype")
