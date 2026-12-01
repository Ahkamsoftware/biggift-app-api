"""make password_hash nullable for invited users

Revision ID: make_password_nullable_001
Revises: add_invite_sent_001
Create Date: 2026-02-27 13:35:00

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'make_password_nullable_001'
down_revision = 'add_invite_sent_001'
branch_labels = None
depends_on = None


def upgrade() -> None:
    """
    Make password_hash nullable to support invite-based user creation.
    Invited users don't have a password until they complete setup.
    """
    op.alter_column('users', 'password_hash',
                    existing_type=sa.String(),
                    nullable=True)


def downgrade() -> None:
    """
    Restore password_hash to NOT NULL.
    Note: This will fail if there are users with NULL password_hash.
    """
    # First, you would need to set a dummy password for users with NULL password_hash
    # op.execute("UPDATE users SET password_hash = 'PENDING_INVITE' WHERE password_hash IS NULL")
    
    op.alter_column('users', 'password_hash',
                    existing_type=sa.String(),
                    nullable=False)
