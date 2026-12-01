"""Add product enum types

Revision ID: 17a1a605a43a
Revises: 9461b1cacb2f
Create Date: 2026-02-16 13:18:23.581284

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '17a1a605a43a'
down_revision: Union[str, Sequence[str], None] = '9461b1cacb2f'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    # Create ProductStatus enum type
    productstatus_enum = sa.Enum(
        'DRAFT', 'PENDING_REVIEW', 'PUBLISHED', 'UNPUBLISHED', 'ARCHIVED',
        name='productstatus',
        create_type=True
    )
    productstatus_enum.create(op.get_bind(), checkfirst=True)
    
    # Create VisibilityType enum type
    visibilitytype_enum = sa.Enum(
        'PUBLIC', 'PRIVATE', 'VENDOR_ONLY',
        name='visibilitytype',
        create_type=True
    )
    visibilitytype_enum.create(op.get_bind(), checkfirst=True)
    
    # Drop default values first
    op.alter_column('products', 'status', server_default=None)
    op.alter_column('products', 'visibility', server_default=None)
    
    # Alter columns to use enum types (cast VARCHAR to enum)
    op.execute("ALTER TABLE products ALTER COLUMN status TYPE productstatus USING status::productstatus")
    op.execute("ALTER TABLE products ALTER COLUMN visibility TYPE visibilitytype USING visibility::visibilitytype")
    
    # Re-add defaults with enum types
    op.execute("ALTER TABLE products ALTER COLUMN status SET DEFAULT 'DRAFT'::productstatus")
    op.execute("ALTER TABLE products ALTER COLUMN visibility SET DEFAULT 'PUBLIC'::visibilitytype")


def downgrade() -> None:
    """Downgrade schema."""
    # Drop defaults
    op.alter_column('products', 'status', server_default=None)
    op.alter_column('products', 'visibility', server_default=None)
    
    # Alter columns back to VARCHAR
    op.execute("ALTER TABLE products ALTER COLUMN status TYPE VARCHAR(50)")
    op.execute("ALTER TABLE products ALTER COLUMN visibility TYPE VARCHAR(50)")
    
    # Re-add VARCHAR defaults
    op.execute("ALTER TABLE products ALTER COLUMN status SET DEFAULT 'DRAFT'")
    op.execute("ALTER TABLE products ALTER COLUMN visibility SET DEFAULT 'PUBLIC'")
    
    # Drop enum types
    sa.Enum(name='productstatus').drop(op.get_bind(), checkfirst=True)
    sa.Enum(name='visibilitytype').drop(op.get_bind(), checkfirst=True)
