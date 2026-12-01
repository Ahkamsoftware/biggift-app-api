"""Add public_id to product_images for Cloudinary

Revision ID: f8c3a7b4d9e2
Revises: a8f9d3c5b2e1
Create Date: 2026-02-24 10:42:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'f8c3a7b4d9e2'
down_revision: Union[str, Sequence[str], None] = 'a8f9d3c5b2e1'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Add public_id column to product_images table for Cloudinary integration."""
    op.add_column('product_images', sa.Column('public_id', sa.String(length=500), nullable=True))


def downgrade() -> None:
    """Remove public_id column from product_images table."""
    op.drop_column('product_images', 'public_id')
