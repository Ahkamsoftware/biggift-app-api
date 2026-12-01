"""add business_id to vendors

Revision ID: b7c8d9e0f1a2
Revises: 67a8b9c0d1e2
Create Date: 2026-04-05 20:00:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b7c8d9e0f1a2'
down_revision: Union[str, Sequence[str], None] = '67a8b9c0d1e2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Add business_id column as nullable first
    op.add_column('vendors', sa.Column('business_id', sa.String(length=20), nullable=True))
    op.create_index(op.f('ix_vendors_business_id'), 'vendors', ['business_id'], unique=True)

    # 2. Populate existing records with BSxxx format
    # Using raw SQL for efficiency and compatibility
    op.execute("UPDATE vendors SET business_id = 'BS' || LPAD(id::text, 3, '0') WHERE business_id IS NULL")

    # 3. Make it unique and optional (since it's generated on approval or by admin)
    # The model says Mapped[str | None], so nullable=True is fine, 
    # but unique=True is enforced by the index.


def downgrade() -> None:
    op.drop_index(op.f('ix_vendors_business_id'), table_name='vendors')
    op.drop_column('vendors', 'business_id')
