"""Add wizard_completeness column only

Revision ID: 9461b1cacb2f
Revises: a732755f5aae
Create Date: 2026-02-16 13:16:16.342468

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '9461b1cacb2f'
down_revision: Union[str, Sequence[str], None] = 'a732755f5aae'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    # Add wizard_completeness column to products table with default value
    op.add_column('products', 
        sa.Column('wizard_completeness', sa.JSON(), nullable=False, 
                  server_default=sa.text("'{}'::json"))
    )


def downgrade() -> None:
    """Downgrade schema."""
    # Remove wizard_completeness column from products table
    op.drop_column('products', 'wizard_completeness')
