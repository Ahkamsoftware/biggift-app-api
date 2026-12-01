"""add_product_visibility_field

Revision ID: cd1ef7a2b9f3
Revises: b9d2e1f5c3a8
Create Date: 2026-02-24 18:40:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'cd1ef7a2b9f3'
down_revision: Union[str, Sequence[str], None] = 'b9d2e1f5c3a8'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """
    Add product_visibility column to products table.
    
    This enables multi-tenant product visibility control:
    - PUBLIC: Visible to everyone (global catalog)
    - VENDOR: Visible only to curated vendors
    
    Note: vendor_curations table already exists from vendor models.
    """
    # Create ProductVisibility enum type
    op.execute("CREATE TYPE productvisibility AS ENUM ('PUBLIC', 'VENDOR')")
    
    # Add product_visibility column with PUBLIC as default
    op.add_column(
        'products',
        sa.Column(
            'product_visibility',
            sa.Enum('PUBLIC', 'VENDOR', name='productvisibility'),
            nullable=False,
            server_default='PUBLIC',
            comment='Controls product visibility: PUBLIC (all) or VENDOR (curated only)'
        )
    )
    
    # Add index for performance
    op.create_index(
        'ix_products_product_visibility',
        'products',
        ['product_visibility'],
        unique=False
    )
    
    # Add composite index for common query pattern (status + product_visibility)
    op.create_index(
        'ix_products_status_product_visibility',
        'products',
        ['status', 'product_visibility'],
        unique=False
    )


def downgrade() -> None:
    """Remove product_visibility column and related indexes."""
    # Drop indexes
    op.drop_index('ix_products_status_product_visibility', table_name='products')
    op.drop_index('ix_products_product_visibility', table_name='products')
    
    # Drop column
    op.drop_column('products', 'product_visibility')
    
    # Drop enum type
    op.execute("DROP TYPE productvisibility")
