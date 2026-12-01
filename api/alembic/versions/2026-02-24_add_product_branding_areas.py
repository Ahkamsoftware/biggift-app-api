"""Add product_branding_areas table for step-4 customization

Revision ID: b9d2e1f5c3a8
Revises: f8c3a7b4d9e2
Create Date: 2026-02-24 11:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = 'b9d2e1f5c3a8'
down_revision: Union[str, Sequence[str], None] = 'f8c3a7b4d9e2'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Add product_branding_areas table for coordinate-based customization."""
    
    op.create_table(
        'product_branding_areas',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('product_id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(length=100), nullable=False),
        sa.Column('reference_image_id', sa.Integer(), nullable=False),
        sa.Column('x_coordinate', sa.Integer(), nullable=False),
        sa.Column('y_coordinate', sa.Integer(), nullable=False),
        sa.Column('width', sa.Integer(), nullable=False),
        sa.Column('height', sa.Integer(), nullable=False),
        sa.Column('customization_price', sa.Numeric(precision=12, scale=2), nullable=False, server_default='0'),
        sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(), server_default=sa.text('now()'), nullable=True),
        sa.ForeignKeyConstraint(['product_id'], ['products.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['reference_image_id'], ['product_images.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )
    
    # Add indexes for performance
    op.create_index(
        'ix_product_branding_areas_id',
        'product_branding_areas',
        ['id'],
        unique=False
    )
    op.create_index(
        'ix_product_branding_areas_product_id',
        'product_branding_areas',
        ['product_id'],
        unique=False
    )
    op.create_index(
        'ix_product_branding_areas_reference_image_id',
        'product_branding_areas',
        ['reference_image_id'],
        unique=False
    )


def downgrade() -> None:
    """Remove product_branding_areas table."""
    
    op.drop_index('ix_product_branding_areas_reference_image_id', table_name='product_branding_areas')
    op.drop_index('ix_product_branding_areas_product_id', table_name='product_branding_areas')
    op.drop_index('ix_product_branding_areas_id', table_name='product_branding_areas')
    op.drop_table('product_branding_areas')
