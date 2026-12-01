"""Merge migration heads

Revision ID: d55f18f54274
Revises: c505e480112b, update_user_types
Create Date: 2026-01-25 06:47:29.990416

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'd55f18f54274'
down_revision: Union[str, Sequence[str], None] = ('c505e480112b', 'update_user_types')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass
