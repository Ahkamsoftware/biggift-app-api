"""sync vendors columns

Revision ID: 5044c9d91864
Revises: 61468d12f641
Create Date: 2026-03-23 12:26:03.857494

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '5044c9d91864'
down_revision: Union[str, Sequence[str], None] = '61468d12f641'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column('vendors', sa.Column('company_description', sa.Text(), nullable=True))
    op.add_column('vendors', sa.Column('website', sa.String(length=255), nullable=True))
    op.add_column('vendors', sa.Column('wallet_threshold_limit', sa.Numeric(precision=12, scale=2), server_default='100.00', nullable=False, comment='Minimum balance threshold for dashboard alerts'))
    op.add_column('vendors', sa.Column('low_stock_notification', sa.Boolean(), server_default='true', nullable=False, comment='Whether to receive alerts when catalog products are low on stock'))
    op.add_column('vendors', sa.Column('low_stock_threshold', sa.Integer(), server_default='10', nullable=False, comment='Default threshold for low stock alerts'))
    op.add_column('vendors', sa.Column('custom_invite_message', sa.Text(), nullable=True, comment='Custom branded message for employee invitations'))


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column('vendors', 'custom_invite_message')
    op.drop_column('vendors', 'low_stock_threshold')
    op.drop_column('vendors', 'low_stock_notification')
    op.drop_column('vendors', 'wallet_threshold_limit')
    op.drop_column('vendors', 'website')
    op.drop_column('vendors', 'company_description')
