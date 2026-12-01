"""merge email logging and phone number migrations

Revision ID: merge_email_phone_001
Revises: f1e2d3c4b5a6, add_phone_number_001, add_email_logging_001
Create Date: 2026-02-27 14:50:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'merge_email_phone_001'
down_revision: Union[str, Sequence[str], None] = ('f1e2d3c4b5a6', 'add_phone_number_001', 'add_email_logging_001')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """
    Merge migration - combines email logging tables, phone number addition,
    and vendor curations branches into single head.
    
    No schema changes needed - just merges the migration branches.
    """
    pass


def downgrade() -> None:
    """
    Downgrade to the three parent revisions.
    No schema changes needed.
    """
    pass

