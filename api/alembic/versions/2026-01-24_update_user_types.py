"""Update UserType enum values

Revision ID: update_user_types
Revises: add_profile_tables
Create Date: 2026-01-24 14:45:00.000000

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "update_user_types"
down_revision: Union[str, None] = "add_profile_tables"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # This migration updates user_type values from old format to new format
    # For PostgreSQL, we need to handle the enum type carefully
    
    connection = op.get_bind()
    
    # Only run PostgreSQL-specific enum updates if on PostgreSQL
    if connection.dialect.name == "postgresql":
        # Add missing values to usertype
        op.execute("ALTER TYPE usertype ADD VALUE IF NOT EXISTS 'SUPER_ADMIN'")
        op.execute("ALTER TYPE usertype ADD VALUE IF NOT EXISTS 'VENDOR_ADMIN'")
        op.execute("ALTER TYPE usertype ADD VALUE IF NOT EXISTS 'VENDOR_EMPLOYEE'")
        op.execute("ALTER TYPE usertype ADD VALUE IF NOT EXISTS 'NORMAL_USER'")
        
        # Add missing value to userstatus
        op.execute("ALTER TYPE userstatus ADD VALUE IF NOT EXISTS 'INVITE_SENT'")
        
        # Data migration: Convert SUPERADMIN to SUPER_ADMIN if any exist
        op.execute("UPDATE users SET user_type = 'SUPER_ADMIN' WHERE user_type::text = 'SUPERADMIN'")
    else:
        # SQLite or other: just update the data (user_type is a string/varchar)
        op.execute("UPDATE users SET user_type = 'SUPER_ADMIN' WHERE user_type = 'SUPERADMIN'")


def downgrade() -> None:
    # Reverting enum values is complex in PostgreSQL and usually not recommended
    # because existing data might depend on them.
    pass
