"""Merge heads to fix multiple heads error

Revision ID: merge_heads_for_currency
Revises: d2e1f0a9c8b7, add_currency_columns
Create Date: 2026-04-07 18:45:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'merge_heads_for_currency'
down_revision: Union[str, Sequence[str], None] = ('d2e1f0a9c8b7', 'add_currency_columns')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Merge heads."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass
