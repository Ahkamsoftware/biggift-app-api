"""update_brand_store_requests_schema

Revision ID: c3dc6e22f467
Revises: 3eb4810d4bd0
Create Date: 2026-02-18 20:28:16.068332

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'c3dc6e22f467'
down_revision: Union[str, Sequence[str], None] = '3eb4810d4bd0'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    # Add new columns
    op.add_column('brand_store_requests', sa.Column('industry', sa.String(length=100), nullable=True))
    op.add_column('brand_store_requests', sa.Column('number_of_employees', sa.String(length=50), nullable=True))
    op.add_column('brand_store_requests', sa.Column('company_address', sa.Text(), nullable=True))
    op.add_column('brand_store_requests', sa.Column('message', sa.Text(), nullable=True))
    
    # Migrate data from business_details to message
    op.execute('UPDATE brand_store_requests SET message = business_details WHERE business_details IS NOT NULL')
    
    # Drop old column
    op.drop_column('brand_store_requests', 'business_details')


def downgrade() -> None:
    """Downgrade schema."""
    # Add back business_details column
    op.add_column('brand_store_requests', sa.Column('business_details', sa.Text(), nullable=True))
    
    # Migrate data back
    op.execute('UPDATE brand_store_requests SET business_details = message WHERE message IS NOT NULL')
    
    # Drop new columns
    op.drop_column('brand_store_requests', 'message')
    op.drop_column('brand_store_requests', 'company_address')
    op.drop_column('brand_store_requests', 'number_of_employees')
    op.drop_column('brand_store_requests', 'industry')
