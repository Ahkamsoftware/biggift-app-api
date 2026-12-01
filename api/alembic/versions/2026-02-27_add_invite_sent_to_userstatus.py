"""add invite_sent to userstatus enum

Revision ID: add_invite_sent_001
Revises: add_employee_invites_001
Create Date: 2026-02-27 13:30:00

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'add_invite_sent_001'
down_revision = 'add_employee_invites_001'
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Add INVITE_SENT value to userstatus enum"""
    connection = op.get_bind()
    if connection.dialect.name == "postgresql":
        # Check if the value already exists to avoid errors
        op.execute("ALTER TYPE userstatus ADD VALUE IF NOT EXISTS 'INVITE_SENT'")


def downgrade() -> None:
    """
    Note: PostgreSQL does not support removing enum values.
    To downgrade, you would need to:
    1. Remove all references to INVITE_SENT
    2. Drop and recreate the enum
    This is intentionally left unimplemented to prevent data loss.
    """
    pass
