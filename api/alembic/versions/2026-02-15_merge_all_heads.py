"""merge_all_heads

Revision ID: a732755f5aae
Revises: 23cf8ac8bfee, add_audit_logs, add_product_requests
Create Date: 2026-02-15 09:53:31.569506

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a732755f5aae'
down_revision: Union[str, Sequence[str], None] = ('23cf8ac8bfee', 'add_audit_logs', 'add_product_requests')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass
