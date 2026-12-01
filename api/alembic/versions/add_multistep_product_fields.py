"""
Database Migration for Multi-Step Product Creation

Revision ID: add_multistep_product_fields
Revises: drop_old_audit_columns
Create Date: 2026-02-20

This migration adds all required fields for the multi-step product creation workflow.
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers
revision = 'add_multistep_product_fields'
down_revision = 'drop_old_audit_columns'
branch_labels = None
depends_on = None


def upgrade():
    """
    Add fields required for multi-step product creation workflow.
    """
    
    # ===== PRODUCTS TABLE UPDATES =====
    
    # Add new product fields
    op.add_column('products', sa.Column('product_name', sa.String(200), nullable=True))
    op.add_column('products', sa.Column('brand', sa.String(100), nullable=True))
    op.add_column('products', sa.Column('compare_price', sa.Numeric(12, 2), nullable=True))
    op.add_column('products', sa.Column('gst_percentage', sa.Numeric(5, 2), server_default='18.00', nullable=False))
    op.add_column('products', sa.Column('stock', sa.Integer(), server_default='0', nullable=False))
    op.add_column('products', sa.Column('current_step', sa.Integer(), server_default='1', nullable=False))
    op.add_column('products', sa.Column('category_id', sa.Integer(), nullable=True))
    op.add_column('products', sa.Column('short_description', sa.Text(), nullable=True))
    op.add_column('products', sa.Column('published_at', sa.DateTime(), nullable=True))
    
    # Rename 'name' to match new schema if needed
    # op.alter_column('products', 'name', new_column_name='product_name')
    
    # Add foreign key for category
    op.create_foreign_key(
        'fk_products_category',
        'products', 'categories',
        ['category_id'], ['id'],
        ondelete='SET NULL'
    )
    
    # Add indexes for performance
    op.create_index('ix_products_category_id', 'products', ['category_id'])
    op.create_index('ix_products_current_step', 'products', ['current_step'])
    op.create_index('ix_products_vendor_status', 'products', ['vendor_id', 'status'])
    # ix_products_subcategory_status is already created in 2026_01_25_create_search_indexes.py
    
    # Add check constraint for compare_price
    op.create_check_constraint(
        'chk_compare_price_greater_than_base',
        'products',
        'compare_price IS NULL OR compare_price > base_price'
    )
    
    # Add check constraint for GST percentage
    op.create_check_constraint(
        'chk_gst_percentage_valid',
        'products',
        'gst_percentage >= 0 AND gst_percentage <= 100'
    )
    
    # ===== PRODUCT_VARIANTS TABLE UPDATES =====
    
    # Add new variant fields
    op.add_column('product_variants', sa.Column('combination_name', sa.String(500), nullable=True))
    op.add_column('product_variants', sa.Column('combination_hash', sa.String(16), nullable=True))
    op.add_column('product_variants', sa.Column('option_value_ids', postgresql.JSON(), nullable=True))
    op.add_column('product_variants', sa.Column('price', sa.Numeric(12, 2), nullable=True))
    op.add_column('product_variants', sa.Column('stock', sa.Integer(), server_default='0', nullable=False))
    op.add_column('product_variants', sa.Column('is_available', sa.Boolean(), server_default='true', nullable=False))
    
    # Create unique constraint on combination hash
    op.create_unique_constraint(
        'uq_product_variant_combination',
        'product_variants',
        ['product_id', 'combination_hash']
    )
    
    # Add index on combination_hash
    op.create_index('ix_product_variants_combination_hash', 'product_variants', ['combination_hash'])
    op.create_index('ix_product_variants_is_available', 'product_variants', ['is_available'])
    
    # ===== PRODUCT_IMAGES TABLE UPDATES =====
    
    # Add new image fields
    op.add_column('product_images', sa.Column('thumbnail_url', sa.String(500), nullable=True))
    op.add_column('product_images', sa.Column('is_primary', sa.Boolean(), server_default='false', nullable=False))
    
    # Add index for primary image queries
    op.create_index('ix_product_images_is_primary', 'product_images', ['product_id', 'is_primary'])
    op.create_index('ix_product_images_display_order', 'product_images', ['product_id', 'display_order'])
    
    # ===== BRANDING_AREAS TABLE UPDATES (if not present) =====
    
    # Add max dimensions if not present
    op.add_column('branding_areas', sa.Column('max_width', sa.Numeric(10, 2), nullable=True))
    op.add_column('branding_areas', sa.Column('max_height', sa.Numeric(10, 2), nullable=True))
    
    # ===== NEW TABLE: STOCK_LOGS (Commented out as it's duplicated in a later migration) =====
    
    # op.create_table(
    #     'stock_logs',
    #     sa.Column('id', sa.Integer(), primary_key=True, autoincrement=True),
    #     sa.Column('variant_id', sa.Integer(), sa.ForeignKey('product_variants.id'), nullable=False),
    #     sa.Column('transaction_type', sa.String(50), nullable=False),
    #     sa.Column('change_amount', sa.Integer(), nullable=False),
    #     sa.Column('balance_after', sa.Integer(), nullable=False),
    #     sa.Column('reference_id', sa.String(100), nullable=True),
    #     sa.Column('reason', sa.Text(), nullable=True),
    #     sa.Column('performed_by_id', sa.Integer(), sa.ForeignKey('users.id'), nullable=True),
    #     sa.Column('created_at', sa.DateTime(), server_default=sa.func.now(), nullable=False)
    # )
    
    # op.create_index('ix_stock_logs_variant_id', 'stock_logs', ['variant_id'])
    # op.create_index('ix_stock_logs_created_at', 'stock_logs', ['created_at'])
    # op.create_index('ix_stock_logs_reference_id', 'stock_logs', ['reference_id'])
    
    # ===== DATA MIGRATION =====
    
    # Migrate existing data if needed
    # Set default product_name from 'name' if column existed
    # op.execute("UPDATE products SET product_name = name WHERE product_name IS NULL")
    
    # Set default current_step based on product completeness
    op.execute("""
        UPDATE products 
        SET current_step = CASE
            WHEN description IS NOT NULL AND (SELECT COUNT(*) FROM product_images WHERE product_images.product_id = products.id) > 0 THEN 4
            WHEN description IS NOT NULL THEN 3
            WHEN base_price IS NOT NULL THEN 2
            ELSE 1
        END
        WHERE current_step = 1
    """)
    
    # Generate combination_hash for existing variants
    op.execute("""
        UPDATE product_variants
        SET combination_hash = LEFT(MD5(CAST(attributes AS TEXT)), 16)
        WHERE combination_hash IS NULL AND attributes IS NOT NULL
    """)
    
    # Generate combination_name for existing variants
    op.execute("""
        UPDATE product_variants
        SET combination_name = name
        WHERE combination_name IS NULL AND name IS NOT NULL
    """)


def downgrade():
    """
    Reverse the migration.
    """
    
    # Drop stock_logs table
    # op.drop_table('stock_logs')
    
    # Drop indexes
    op.drop_index('ix_product_images_display_order', 'product_images')
    op.drop_index('ix_product_images_is_primary', 'product_images')
    op.drop_index('ix_product_variants_is_available', 'product_variants')
    op.drop_index('ix_product_variants_combination_hash', 'product_variants')
    op.drop_index('ix_products_vendor_status', 'products')
    op.drop_index('ix_products_current_step', 'products')
    op.drop_index('ix_products_category_id', 'products')
    
    # Drop constraints
    op.drop_constraint('uq_product_variant_combination', 'product_variants', type_='unique')
    op.drop_constraint('chk_gst_percentage_valid', 'products', type_='check')
    op.drop_constraint('chk_compare_price_greater_than_base', 'products', type_='check')
    op.drop_constraint('fk_products_category', 'products', type_='foreignkey')
    
    # Drop columns from branding_areas
    op.drop_column('branding_areas', 'max_height')
    op.drop_column('branding_areas', 'max_width')
    
    # Drop columns from product_images
    op.drop_column('product_images', 'is_primary')
    op.drop_column('product_images', 'thumbnail_url')
    
    # Drop columns from product_variants
    op.drop_column('product_variants', 'is_available')
    op.drop_column('product_variants', 'stock')
    op.drop_column('product_variants', 'price')
    op.drop_column('product_variants', 'option_value_ids')
    op.drop_column('product_variants', 'combination_hash')
    op.drop_column('product_variants', 'combination_name')
    
    # Drop columns from products
    op.drop_column('products', 'published_at')
    op.drop_column('products', 'short_description')
    op.drop_column('products', 'category_id')
    op.drop_column('products', 'current_step')
    op.drop_column('products', 'stock')
    op.drop_column('products', 'gst_percentage')
    op.drop_column('products', 'compare_price')
    op.drop_column('products', 'brand')
    op.drop_column('products', 'product_name')
