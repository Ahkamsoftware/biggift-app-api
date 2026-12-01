"""Merge diverging migration heads

Revision ID: a1b2c3d4e5f6
Revises: bc07a027606a, 2b1864e426bb
Create Date: 2026-06-13 15:00:00.000000

This merge migration unifies two diverging branches:
  - Branch A: bc07a027606a (add_saveddesign_model)
  - Branch B: 2b1864e426bb (add_analytics_to_banners)

Both branches forked from the same ancestor without a prior merge.
Running 'alembic upgrade heads' on the server resolves both branches
and this migration creates the single unified head going forward.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a1b2c3d4e5f6'
down_revision: Union[str, Sequence[str], None] = ('bc07a027606a', '2b1864e426bb')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """No schema changes — this is a structural merge only."""
    pass


def downgrade() -> None:
    """No schema changes — this is a structural merge only."""
    pass
