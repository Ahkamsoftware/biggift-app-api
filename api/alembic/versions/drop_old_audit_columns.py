"""Drop old event and timestamp columns from audit_logs

Revision ID: drop_old_audit_columns
Revises: add_product_options
Create Date: 2026-02-20 14:40:00.000000

"""
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = 'drop_old_audit_columns'
down_revision = 'add_product_options'
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Drop old event and timestamp columns from audit_logs table."""
    
    # Check if columns exist before dropping
    op.execute("""
        ALTER TABLE audit_logs 
        DROP COLUMN IF EXISTS event,
        DROP COLUMN IF EXISTS timestamp
    """)


def downgrade() -> None:
    """Restore old event and timestamp columns."""
    
    # Re-add the old columns if downgrade is needed
    op.add_column('audit_logs', sa.Column('event', sa.String(length=50), nullable=True))
    op.add_column('audit_logs', sa.Column('timestamp', sa.DateTime(), nullable=True))
