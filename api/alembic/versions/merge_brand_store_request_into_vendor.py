"""Merge BrandStoreRequest into Vendor model

Revision ID: merge_brand_store_into_vendor
Revises: 0218ea4360e4
Create Date: 2026-02-19 00:00:00.000000

This migration:
1. Updates VendorStatus enum to include PENDING and REJECTED
2. Adds new columns to vendors table for application tracking
3. Migrates data from brand_store_requests to vendors
4. Drops brand_store_requests table
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = 'merge_brand_store_into_vendor'
down_revision = '0218ea4360e4'
branch_labels = None
depends_on = None


def upgrade() -> None:
    """
    Upgrade database schema to merge BrandStoreRequest into Vendor.
    """
    
    # Note: VendorStatus uses native_enum=False, so it's stored as VARCHAR
    # No need to alter enum types
    
    # 1. Change default status from ACTIVE to PENDING
    op.alter_column('vendors', 'status',
                    server_default='PENDING',
                    existing_type=sa.String(20),
                    existing_nullable=False)
    
    # 2. Add new application tracking columns to vendors table
    op.add_column('vendors', sa.Column('contact_name', sa.String(200), nullable=True))
    op.add_column('vendors', sa.Column('contact_email', sa.String(255), nullable=True))
    op.add_column('vendors', sa.Column('contact_phone', sa.String(20), nullable=True))
    op.add_column('vendors', sa.Column('industry', sa.String(100), nullable=True))
    op.add_column('vendors', sa.Column('number_of_employees', sa.String(50), nullable=True))
    op.add_column('vendors', sa.Column('application_message', sa.Text, nullable=True))
    
    # 3. Add approval tracking columns
    op.add_column('vendors', sa.Column('approved_at', sa.DateTime, nullable=True))
    op.add_column('vendors', sa.Column('approved_by_id', sa.Integer, nullable=True))
    
    # 4. Add rejection tracking columns
    op.add_column('vendors', sa.Column('rejected_at', sa.DateTime, nullable=True))
    op.add_column('vendors', sa.Column('rejected_by_id', sa.Integer, nullable=True))
    op.add_column('vendors', sa.Column('rejection_reason', sa.Text, nullable=True))
    
    # 5. Create index on contact_email
    op.create_index('ix_vendors_contact_email', 'vendors', ['contact_email'])
    
    # 6. Migrate data from brand_store_requests to vendors (if table exists)
    # Check if brand_store_requests table exists
    connection = op.get_bind()
    inspector = sa.inspect(connection)
    
    if 'brand_store_requests' in inspector.get_table_names():
        # Migrate PENDING requests to vendors with status=PENDING
        op.execute("""
            INSERT INTO vendors (
                company_name,
                slug,
                status,
                subscription_tier,
                business_address,
                contact_name,
                contact_email,
                contact_phone,
                industry,
                number_of_employees,
                application_message,
                created_at,
                updated_at
            )
            SELECT 
                company_name,
                LOWER(REGEXP_REPLACE(REGEXP_REPLACE(company_name, '[^\\w\\s-]', '', 'g'), '[-\\s]+', '-', 'g')),
                'PENDING',
                'BRONZE',
                company_address,
                contact_name,
                contact_email,
                contact_phone,
                industry,
                number_of_employees,
                message,
                created_at,
                COALESCE(processed_at, created_at)
            FROM brand_store_requests
            WHERE status = 'PENDING'
            ON CONFLICT (company_name) DO NOTHING;
        """)
        
        # Note: APPROVED and REJECTED requests are not migrated as they should
        # already have corresponding vendors in the system. If needed, handle
        # these separately based on your business logic.
        
        # 7. Drop brand_store_requests table
        op.drop_table('brand_store_requests')


def downgrade() -> None:
    """
    Downgrade database schema (restore BrandStoreRequest table).
    
    WARNING: This will lose data. Only use in development.
    """
    
    # 1. Recreate brand_store_requests table
    op.create_table(
        'brand_store_requests',
        sa.Column('id', sa.Integer, primary_key=True, index=True),
        sa.Column('company_name', sa.String(200), nullable=False),
        sa.Column('contact_name', sa.String(200), nullable=False),
        sa.Column('contact_email', sa.String(255), nullable=False, index=True),
        sa.Column('contact_phone', sa.String(20), nullable=True),
        sa.Column('industry', sa.String(100), nullable=True),
        sa.Column('number_of_employees', sa.String(50), nullable=True),
        sa.Column('company_address', sa.Text, nullable=True),
        sa.Column('message', sa.Text, nullable=True),
        sa.Column('status', sa.String(20), nullable=False, server_default='PENDING', index=True),
        sa.Column('created_at', sa.DateTime, server_default=sa.func.now(), nullable=False),
        sa.Column('processed_at', sa.DateTime, nullable=True),
        sa.Column('processed_by_id', sa.Integer, nullable=True),
    )
    
    # 2. Migrate PENDING vendors back to brand_store_requests (partial data restoration)
    op.execute("""
        INSERT INTO brand_store_requests (
            company_name,
            contact_name,
            contact_email,
            contact_phone,
            industry,
            number_of_employees,
            company_address,
            message,
            status,
            created_at
        )
        SELECT 
            company_name,
            COALESCE(contact_name, 'Unknown'),
            COALESCE(contact_email, 'unknown@example.com'),
            contact_phone,
            industry,
            number_of_employees,
            business_address,
            application_message,
            'PENDING',
            created_at
        FROM vendors
        WHERE status = 'PENDING';
    """)
    
    # 3. Drop new columns from vendors table
    op.drop_index('ix_vendors_contact_email', 'vendors')
    op.drop_column('vendors', 'rejection_reason')
    op.drop_column('vendors', 'rejected_by_id')
    op.drop_column('vendors', 'rejected_at')
    op.drop_column('vendors', 'approved_by_id')
    op.drop_column('vendors', 'approved_at')
    op.drop_column('vendors', 'application_message')
    op.drop_column('vendors', 'number_of_employees')
    op.drop_column('vendors', 'industry')
    op.drop_column('vendors', 'contact_phone')
    op.drop_column('vendors', 'contact_email')
    op.drop_column('vendors', 'contact_name')
    
    # 4. Change default status back to ACTIVE
    op.alter_column('vendors', 'status',
                    server_default='ACTIVE',
                    existing_type=sa.String(20),
                    existing_nullable=False)
    
    # Note: VendorStatus uses native_enum=False (stored as VARCHAR)
    # No enum-specific cleanup needed
