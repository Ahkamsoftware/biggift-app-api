"""remove_vendor_from_products

Revision ID: a8f9d3c5b2e1
Revises: add_multistep_product_fields
Create Date: 2026-02-21 17:20:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a8f9d3c5b2e1'
down_revision: Union[str, Sequence[str], None] = 'add_multistep_product_fields'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """
    Migration to remove vendor_id from products and add created_by_admin_id.
    This migration transforms the product management system from vendor-based to admin-based.
    """
    
    # Step 1: Add new created_by_admin_id column (nullable initially)
    op.add_column('products', 
        sa.Column('created_by_admin_id', sa.Integer(), nullable=True)
    )
    
    # Step 2: Create index for performance
    op.create_index(
        'ix_products_created_by_admin_id', 
        'products', 
        ['created_by_admin_id'],
        unique=False
    )
    
    # Step 3: Add foreign key constraint
    op.create_foreign_key(
        'fk_products_created_by_admin_id_users',
        'products', 'users',
        ['created_by_admin_id'], ['id'],
        ondelete='SET NULL'
    )
    
    # Step 4: Migrate existing data - set to first admin/super_admin user
    # This ensures all existing products have a creator
    op.execute("""
        UPDATE products 
        SET created_by_admin_id = (
            SELECT id FROM users 
            WHERE user_type IN ('ADMIN', 'SUPER_ADMIN')
            ORDER BY id ASC
            LIMIT 1
        )
        WHERE created_by_admin_id IS NULL
    """)
    
    # Step 5: Make created_by_admin_id NOT NULL after data migration
    op.alter_column('products', 'created_by_admin_id',
                    existing_type=sa.Integer(),
                    nullable=False)
    
    # Step 6: Drop old vendor_id foreign key constraint
    # Find the constraint name first - it might vary
    op.execute("""
        DO $$ 
        DECLARE
            constraint_name TEXT;
        BEGIN
            SELECT con.conname INTO constraint_name
            FROM pg_constraint con
            JOIN pg_class rel ON rel.oid = con.conrelid
            WHERE rel.relname = 'products' 
            AND con.contype = 'f'
            AND con.conkey = ARRAY[(
                SELECT attnum FROM pg_attribute 
                WHERE attrelid = rel.oid AND attname = 'vendor_id'
            )]
            LIMIT 1;
            
            IF constraint_name IS NOT NULL THEN
                EXECUTE 'ALTER TABLE products DROP CONSTRAINT ' || constraint_name;
            END IF;
        END $$;
    """)
    
    # Step 7: Drop the vendor_id column
    op.drop_column('products', 'vendor_id')


def downgrade() -> None:
    """
    Rollback migration - restore vendor_id column.
    WARNING: This will cause data loss as we cannot reliably restore vendor ownership.
    """
    
    # Step 1: Re-add vendor_id column (nullable)
    op.add_column('products',
        sa.Column('vendor_id', sa.Integer(), nullable=True)
    )
    
    # Step 2: Create index
    op.create_index(
        'ix_products_vendor_id',
        'products',
        ['vendor_id'],
        unique=False
    )
    
    # Step 3: Add foreign key
    # Note: This assumes vendors table still exists
    op.create_foreign_key(
        'fk_products_vendor_id_vendors',
        'products', 'vendors',
        ['vendor_id'], ['id'],
        ondelete='CASCADE'
    )
    
    # Step 4: Drop new column foreign key
    op.drop_constraint('fk_products_created_by_admin_id_users', 'products', type_='foreignkey')
    
    # Step 5: Drop index
    op.drop_index('ix_products_created_by_admin_id', 'products')
    
    # Step 6: Drop the created_by_admin_id column
    op.drop_column('products', 'created_by_admin_id')
