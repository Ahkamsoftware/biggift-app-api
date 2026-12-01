"""merge_multiple_heads

Revision ID: aec953a56dcc
Revises: 0455d6d8cbbc, b9d2e1f5c3a8
Create Date: 2026-02-24 18:35:32.645463

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'aec953a56dcc'
down_revision: Union[str, Sequence[str], None] = ('0455d6d8cbbc', 'b9d2e1f5c3a8')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass
