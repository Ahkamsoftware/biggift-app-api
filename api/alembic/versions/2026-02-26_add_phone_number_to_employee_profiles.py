"""add_phone_number_to_employee_profiles

Revision ID: add_phone_number_001
Revises: add_employee_invites_001
Create Date: 2026-02-26 21:10:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'add_phone_number_001'
down_revision: Union[str, Sequence[str], None] = 'add_employee_invites_001'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Add phone_number column to employee_profiles table."""
    
    # Add phone_number column
    op.add_column(
        'employee_profiles',
        sa.Column(
            'phone_number',
            sa.String(length=20),
            nullable=True,
            comment='Employee phone number with country code'
        )
    )


def downgrade() -> None:
    """Remove phone_number column from employee_profiles table."""
    
    op.drop_column('employee_profiles', 'phone_number')
