"""add category image fields

Revision ID: add_category_image_fields
Revises: restore_tables_001
Create Date: 2026-04-04 15:45:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'add_category_image_fields'
down_revision: Union[str, Sequence[str], None] = 'restore_tables_001'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Adding image fields to categories table
    op.add_column('categories', sa.Column('image_url', sa.String(length=500), nullable=True))
    op.add_column('categories', sa.Column('image_public_id', sa.String(length=255), nullable=True))


def downgrade() -> None:
    # Removing image fields from categories table
    op.drop_column('categories', 'image_public_id')
    op.drop_column('categories', 'image_url')
