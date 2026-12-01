"""make enquiry vendor_id nullable

Revision ID: d2e1f0a9c8b7
Revises: b7c8d9e0f1a2
Create Date: 2026-04-05 20:30:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'd2e1f0a9c8b7'
down_revision: Union[str, Sequence[str], None] = 'b7c8d9e0f1a2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Set vendor_id to nullable
    op.alter_column('enquiries', 'vendor_id',
               existing_type=sa.INTEGER(),
               nullable=True)


def downgrade() -> None:
    # Set vendor_id back to non-nullable (may fail if null values exist)
    op.alter_column('enquiries', 'vendor_id',
               existing_type=sa.INTEGER(),
               nullable=False)
