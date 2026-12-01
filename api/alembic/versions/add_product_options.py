"""Add dynamic product options system

Revision ID: add_product_options
Revises: fix_audit_logs_action_column
Create Date: 2026-02-20 13:00:00.000000

This migration adds support for dynamic, subcategory-specific product options:
- ProductOption: Global option types (Size, Color, Material)
- ProductOptionValue: Specific values for each option (S, M, L)
- SubcategoryOption: Links options to subcategories with configuration
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = 'add_product_options'
down_revision = 'fix_audit_logs_action_column'
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Add product options tables and relationships."""
    
    # Create product_options table
    op.create_table(
        'product_options',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('name', sa.String(length=100), nullable=False),
        sa.Column('display_order', sa.Integer(), nullable=False),
        sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('name', name='uq_product_option_name')
    )
    op.create_index(op.f('ix_product_options_id'), 'product_options', ['id'], unique=False)
    op.create_index(op.f('ix_product_options_name'), 'product_options', ['name'], unique=True)
    
    # Create product_option_values table
    op.create_table(
        'product_option_values',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('option_id', sa.Integer(), nullable=False),
        sa.Column('value', sa.String(length=100), nullable=False),
        sa.Column('display_order', sa.Integer(), nullable=False),
        sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['option_id'], ['product_options.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('option_id', 'value', name='uq_option_value')
    )
    op.create_index(op.f('ix_product_option_values_id'), 'product_option_values', ['id'], unique=False)
    op.create_index(op.f('ix_product_option_values_option_id'), 'product_option_values', ['option_id'], unique=False)
    op.create_index('ix_option_values_option_id_value', 'product_option_values', ['option_id', 'value'], unique=False)
    
    # Create subcategory_options table
    op.create_table(
        'subcategory_options',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('subcategory_id', sa.Integer(), nullable=False),
        sa.Column('option_id', sa.Integer(), nullable=False),
        sa.Column('is_required', sa.Boolean(), nullable=False, server_default='true'),
        sa.Column('display_order', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['subcategory_id'], ['subcategories.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['option_id'], ['product_options.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('subcategory_id', 'option_id', name='uq_subcategory_option')
    )
    op.create_index(op.f('ix_subcategory_options_id'), 'subcategory_options', ['id'], unique=False)
    op.create_index(op.f('ix_subcategory_options_subcategory_id'), 'subcategory_options', ['subcategory_id'], unique=False)
    op.create_index(op.f('ix_subcategory_options_option_id'), 'subcategory_options', ['option_id'], unique=False)
    op.create_index('ix_subcategory_options_subcategory_option', 'subcategory_options', ['subcategory_id', 'option_id'], unique=False)


def downgrade() -> None:
    """Remove product options tables."""
    
    # Drop indexes and tables in reverse order
    op.drop_index('ix_subcategory_options_subcategory_option', table_name='subcategory_options')
    op.drop_index(op.f('ix_subcategory_options_option_id'), table_name='subcategory_options')
    op.drop_index(op.f('ix_subcategory_options_subcategory_id'), table_name='subcategory_options')
    op.drop_index(op.f('ix_subcategory_options_id'), table_name='subcategory_options')
    op.drop_table('subcategory_options')
    
    op.drop_index('ix_option_values_option_id_value', table_name='product_option_values')
    op.drop_index(op.f('ix_product_option_values_option_id'), table_name='product_option_values')
    op.drop_index(op.f('ix_product_option_values_id'), table_name='product_option_values')
    op.drop_table('product_option_values')
    
    op.drop_index(op.f('ix_product_options_name'), table_name='product_options')
    op.drop_index(op.f('ix_product_options_id'), table_name='product_options')
    op.drop_table('product_options')
