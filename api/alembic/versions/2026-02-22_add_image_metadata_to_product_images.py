"""Add image metadata to product_images

Revision ID: 0455d6d8cbbc
Revises: a8f9d3c5b2e1
Create Date: 2026-02-22 04:26:51.310235

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '0455d6d8cbbc'
down_revision: Union[str, Sequence[str], None] = 'a8f9d3c5b2e1'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    # Create Enum types for PostgreSQL (Disabled in favor of native_enum=False for compatibility)
    # def create_enum_if_not_exists(name, values):
    #     values_str = ", ".join([f"'{v}'" for v in values])
    #     op.execute(sa.text(f"DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = '{name}') THEN CREATE TYPE {name} AS ENUM ({values_str}); END IF; END $$;"))

    # 1. CMS/Bulk Import Enums
    # create_enum_if_not_exists('bulkimportstatus', ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED'])
    # create_enum_if_not_exists('contenttype', ['BANNER', 'BLOG', 'CASE_STUDY', 'CATALOGUE', 'STATIC_PAGE'])
    # create_enum_if_not_exists('contentstatus', ['DRAFT', 'REVIEW', 'PUBLISHED', 'UNPUBLISHED', 'ARCHIVED'])
    # create_enum_if_not_exists('mediatype', ['IMAGE', 'PDF', 'VIDEO'])
    # create_enum_if_not_exists('mediastatus', ['ACTIVE', 'UNUSED', 'DEPRECATED', 'DELETED'])
    # create_enum_if_not_exists('leadstatus', ['NEW', 'CONTACTED', 'QUALIFIED', 'CONVERTED', 'LOST'])
    # create_enum_if_not_exists('enquirytype', ['BULK_ORDER', 'CUSTOM_GIFT', 'PARTNERSHIP', 'GENERAL'])
    # create_enum_if_not_exists('enquirystatus', ['NEW', 'ASSIGNED', 'IN_PROGRESS', 'QUOTED', 'CLOSED_WON', 'CLOSED_LOST'])
    
    # 2. Themes/Kits Enums
    # create_enum_if_not_exists('themetype', ['PLATFORM', 'VENDOR', 'CAMPAIGN'])
    # create_enum_if_not_exists('themestatus', ['DRAFT', 'REVIEW', 'PUBLISHED', 'UNPUBLISHED', 'ARCHIVED'])
    # create_enum_if_not_exists('themevisibility', ['PUBLIC', 'VENDOR_ONLY', 'CAMPAIGN_ONLY'])
    # create_enum_if_not_exists('productselectionmode', ['MANUAL', 'CATEGORY_BASED', 'HYBRID'])
    # create_enum_if_not_exists('kitstatus', ['PENDING', 'CUSTOMIZATION_PENDING', 'CUSTOMIZATION_APPROVED', 'CUSTOMIZATION_REJECTED', 'READY_FOR_FULFILLMENT', 'FULFILLED', 'CANCELLED'])
    
    # 3. Customization Enums
    # create_enum_if_not_exists('brandingcontenttype', ['LOGO', 'TEXT', 'BOTH', 'NONE'])
    # create_enum_if_not_exists('fileformat', ['PNG', 'JPG', 'JPEG', 'SVG', 'PDF'])
    # create_enum_if_not_exists('customizationstatus', ['DRAFT', 'SUBMITTED', 'PROOF_GENERATION_FAILED', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'FROZEN'])
    # create_enum_if_not_exists('proofstatus', ['PENDING', 'GENERATING', 'GENERATED', 'FAILED', 'VERIFIED'])
    # create_enum_if_not_exists('approvaldecision', ['APPROVED', 'REJECTED'])
    # create_enum_if_not_exists('rejectionreason', ['LOGO_RESOLUTION_TOO_LOW', 'LOGO_SIZE_INCORRECT', 'INAPPROPRIATE_CONTENT', 'TEXT_TOO_LONG', 'TEXT_CONTAINS_PROFANITY', 'COLORS_NOT_SUPPORTED', 'PLACEMENT_INCORRECT', 'FILE_CORRUPTED', 'DOES_NOT_MEET_BRAND_GUIDELINES', 'PRODUCTION_NOT_FEASIBLE', 'OTHER'])
    
    # 4. Order/Notification Enums
    # create_enum_if_not_exists('notificationtype', ['EMAIL', 'SMS', 'PUSH', 'IN_APP'])
    # create_enum_if_not_exists('refundreason', ['CUSTOMIZATION_REJECTED', 'USER_CANCELLED', 'PAYMENT_FAILED', 'PRODUCT_DEFECTIVE', 'DELIVERY_FAILED', 'USER_RETURN', 'ADMIN_ADJUSTMENT', 'FRAUD'])
    # create_enum_if_not_exists('paymentmethod', ['WALLET', 'RAZORPAY'])
    # create_enum_if_not_exists('paymentstatus', ['PENDING', 'AUTHORIZED', 'CAPTURED', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED', 'APPROVAL_PENDING'])
    # create_enum_if_not_exists('orderstatus', ['DRAFT', 'PENDING_PAYMENT', 'PAYMENT_FAILED', 'PAYMENT_CONFIRMED', 'CUSTOMIZATION_PENDING_APPROVAL', 'CUSTOMIZATION_REJECTED', 'PROCESSING', 'IN_PRODUCTION', 'QUALITY_CHECK', 'SHIPPED', 'DELIVERED', 'COMPLETED', 'RETURN_REQUESTED', 'RETURN_APPROVED', 'RETURN_RECEIVED', 'RETURN_INSPECTED', 'RETURN_REJECTED', 'CANCELLED', 'REFUNDED'])
    # create_enum_if_not_exists('customizationapprovalstatus', ['PENDING', 'APPROVED', 'REJECTED', 'CLARIFICATION_REQUESTED', 'NOT_REQUIRED'])
    # create_enum_if_not_exists('deliverystatus', ['NOT_DISPATCHED', 'IN_TRANSIT', 'LOCAL_COURIER_ASSIGNED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'FAILED', 'RETURNED'])
    
    # 5. Products/Other Enums
    # create_enum_if_not_exists('stocktransactiontype', ['RESTOCK', 'SALE', 'RETURN', 'ADJUSTMENT', 'RESERVATION_LOCK', 'RESERVATION_RELEASE', 'RESERVATION_EXPIRED'])
    # create_enum_if_not_exists('requeststatus', ['PENDING', 'APPROVED', 'REJECTED', 'CLARIFICATION_NEEDED'])
    # create_enum_if_not_exists('securityeventtype', ['TENANT_VIOLATION', 'TENANT_MISMATCH', 'TENANT_CONTEXT_MISSING', 'VENDOR_SUSPENDED_ACCESS', 'UNAUTHORIZED_ACCESS', 'PERMISSION_DENIED'])
    # create_enum_if_not_exists('bannerposition', ['HERO', 'SIDEBAR', 'FOOTER', 'POPUP', 'INLINE'])
    # create_enum_if_not_exists('bannerstatus', ['DRAFT', 'ACTIVE', 'SCHEDULED', 'EXPIRED', 'PAUSED'])

    # ### commands auto generated by Alembic - please adjust! ###
    op.create_table('security_alerts',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('alert_type', sa.String(length=50), nullable=False),
    sa.Column('severity', sa.String(length=20), nullable=False),
    sa.Column('description', sa.String(length=500), nullable=False),
    sa.Column('metadata_json', sa.JSON(), nullable=True),
    sa.Column('created_at', sa.DateTime(), nullable=False),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_security_alerts_alert_type'), 'security_alerts', ['alert_type'], unique=False)
    op.create_index(op.f('ix_security_alerts_id'), 'security_alerts', ['id'], unique=False)
    op.create_table('system_setting_audits',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('setting_id', sa.Integer(), nullable=False),
    sa.Column('key', sa.String(length=100), nullable=False),
    sa.Column('old_value', sa.JSON(), nullable=True),
    sa.Column('new_value', sa.JSON(), nullable=False),
    sa.Column('changed_by', sa.Integer(), nullable=False),
    sa.Column('ip_address', sa.String(length=45), nullable=True),
    sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_system_setting_audits_changed_by'), 'system_setting_audits', ['changed_by'], unique=False)
    op.create_index(op.f('ix_system_setting_audits_id'), 'system_setting_audits', ['id'], unique=False)
    op.create_index(op.f('ix_system_setting_audits_key'), 'system_setting_audits', ['key'], unique=False)
    op.create_index(op.f('ix_system_setting_audits_setting_id'), 'system_setting_audits', ['setting_id'], unique=False)
    op.create_table('addresses',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('user_id', sa.Integer(), nullable=False),
    sa.Column('label', sa.String(length=50), nullable=True),
    sa.Column('full_name', sa.String(length=200), nullable=False),
    sa.Column('phone', sa.String(length=20), nullable=False),
    sa.Column('line1', sa.String(length=255), nullable=False),
    sa.Column('line2', sa.String(length=255), nullable=True),
    sa.Column('city', sa.String(length=100), nullable=False),
    sa.Column('state', sa.String(length=100), nullable=False),
    sa.Column('pincode', sa.String(length=20), nullable=False),
    sa.Column('country', sa.String(length=100), nullable=False),
    sa.Column('is_default', sa.Boolean(), nullable=False),
    sa.Column('created_at', sa.DateTime(), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
    sa.Column('updated_at', sa.DateTime(), server_default=sa.text('CURRENT_TIMESTAMP'), nullable=False),
    sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_addresses_id'), 'addresses', ['id'], unique=False)
    op.create_index(op.f('ix_addresses_user_id'), 'addresses', ['user_id'], unique=False)
    op.create_table('bulk_imports',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('vendor_id', sa.Integer(), nullable=False),
    sa.Column('actor_id', sa.Integer(), nullable=False),
    sa.Column('resource_type', sa.String(length=50), nullable=False),
    sa.Column('status', sa.String(50), nullable=False),
    sa.Column('total_rows', sa.Integer(), nullable=False),
    sa.Column('processed_rows', sa.Integer(), nullable=False),
    sa.Column('success_count', sa.Integer(), nullable=False),
    sa.Column('error_count', sa.Integer(), nullable=False),
    sa.Column('error_log', sa.JSON(), nullable=True),
    sa.Column('file_path', sa.String(length=255), nullable=True),
    sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
    sa.Column('updated_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
    sa.ForeignKeyConstraint(['actor_id'], ['users.id'], ),
    sa.ForeignKeyConstraint(['vendor_id'], ['vendors.id'], ),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_bulk_imports_id'), 'bulk_imports', ['id'], unique=False)
    op.create_index(op.f('ix_bulk_imports_status'), 'bulk_imports', ['status'], unique=False)
    op.create_index(op.f('ix_bulk_imports_vendor_id'), 'bulk_imports', ['vendor_id'], unique=False)
    op.create_table('cms_content',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('content_type', sa.String(50), nullable=False),
    sa.Column('title', sa.String(length=255), nullable=False),
    sa.Column('slug', sa.String(length=255), nullable=False),
    sa.Column('content', sa.Text(), nullable=True),
    sa.Column('excerpt', sa.String(length=500), nullable=True),
    sa.Column('status', sa.String(50), nullable=False),
    sa.Column('meta_title', sa.String(length=70), nullable=True),
    sa.Column('meta_description', sa.String(length=200), nullable=True),
    sa.Column('canonical_url', sa.String(length=500), nullable=True),
    sa.Column('og_title', sa.String(length=60), nullable=True),
    sa.Column('og_description', sa.String(length=200), nullable=True),
    sa.Column('og_image_url', sa.String(length=500), nullable=True),
    sa.Column('scheduled_publish_at', sa.DateTime(), nullable=True),
    sa.Column('scheduled_unpublish_at', sa.DateTime(), nullable=True),
    sa.Column('is_always_active', sa.Boolean(), nullable=False),
    sa.Column('published_at', sa.DateTime(), nullable=True),
    sa.Column('unpublished_at', sa.DateTime(), nullable=True),
    sa.Column('unpublish_reason', sa.Text(), nullable=True),
    sa.Column('version', sa.Integer(), nullable=False),
    sa.Column('created_by', sa.Integer(), nullable=False),
    sa.Column('updated_by', sa.Integer(), nullable=True),
    sa.Column('reviewed_by', sa.Integer(), nullable=True),
    sa.Column('published_by', sa.Integer(), nullable=True),
    sa.Column('review_notes', sa.Text(), nullable=True),
    sa.Column('rejection_reason', sa.Text(), nullable=True),
    sa.Column('click_count', sa.Integer(), nullable=False),
    sa.Column('view_count', sa.Integer(), nullable=False),
    sa.Column('sections', sa.JSON(), nullable=True),
    sa.Column('extra_metadata', sa.JSON(), nullable=True),
    sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
    sa.Column('updated_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
    sa.ForeignKeyConstraint(['created_by'], ['users.id'], ),
    sa.ForeignKeyConstraint(['published_by'], ['users.id'], ),
    sa.ForeignKeyConstraint(['reviewed_by'], ['users.id'], ),
    sa.ForeignKeyConstraint(['updated_by'], ['users.id'], ),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_cms_content_content_type'), 'cms_content', ['content_type'], unique=False)
    op.create_index(op.f('ix_cms_content_created_by'), 'cms_content', ['created_by'], unique=False)
    op.create_index(op.f('ix_cms_content_id'), 'cms_content', ['id'], unique=False)
    op.create_index(op.f('ix_cms_content_scheduled_publish_at'), 'cms_content', ['scheduled_publish_at'], unique=False)
    op.create_index(op.f('ix_cms_content_scheduled_unpublish_at'), 'cms_content', ['scheduled_unpublish_at'], unique=False)
    op.create_index(op.f('ix_cms_content_slug'), 'cms_content', ['slug'], unique=True)
    op.create_index(op.f('ix_cms_content_status'), 'cms_content', ['status'], unique=False)
    op.create_table('cms_media',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('media_type', sa.String(50), nullable=False),
    sa.Column('filename', sa.String(length=255), nullable=False),
    sa.Column('original_filename', sa.String(length=255), nullable=False),
    sa.Column('file_path', sa.String(length=500), nullable=False),
    sa.Column('file_size', sa.Integer(), nullable=False),
    sa.Column('mime_type', sa.String(length=100), nullable=False),
    sa.Column('width', sa.Integer(), nullable=True),
    sa.Column('height', sa.Integer(), nullable=True),
    sa.Column('status', sa.String(50), nullable=False),
    sa.Column('variants', sa.JSON(), nullable=True),
    sa.Column('uploaded_by', sa.Integer(), nullable=False),
    sa.Column('alt_text', sa.String(length=255), nullable=True),
    sa.Column('caption', sa.Text(), nullable=True),
    sa.Column('extra_metadata', sa.JSON(), nullable=True),
    sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
    sa.Column('updated_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
    sa.Column('deleted_at', sa.DateTime(), nullable=True),
    sa.ForeignKeyConstraint(['uploaded_by'], ['users.id'], ),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_cms_media_id'), 'cms_media', ['id'], unique=False)
    op.create_index(op.f('ix_cms_media_media_type'), 'cms_media', ['media_type'], unique=False)
    op.create_index(op.f('ix_cms_media_status'), 'cms_media', ['status'], unique=False)
    op.create_index(op.f('ix_cms_media_uploaded_by'), 'cms_media', ['uploaded_by'], unique=False)
    op.create_table('voucher_purchase_requests',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('vendor_id', sa.Integer(), nullable=False),
    sa.Column('requested_by_id', sa.Integer(), nullable=False),
    sa.Column('amount', sa.Numeric(precision=15, scale=2), nullable=False),
    sa.Column('status', sa.String(length=20), nullable=False),
    sa.Column('payment_reference', sa.String(length=200), nullable=True),
    sa.Column('admin_notes', sa.Text(), nullable=True),
    sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
    sa.Column('processed_at', sa.DateTime(), nullable=True),
    sa.Column('processed_by_id', sa.Integer(), nullable=True),
    sa.ForeignKeyConstraint(['vendor_id'], ['vendors.id'], ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_voucher_purchase_requests_id'), 'voucher_purchase_requests', ['id'], unique=False)
    op.create_index(op.f('ix_voucher_purchase_requests_status'), 'voucher_purchase_requests', ['status'], unique=False)
    op.create_index(op.f('ix_voucher_purchase_requests_vendor_id'), 'voucher_purchase_requests', ['vendor_id'], unique=False)
    op.create_table('vouchers',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('code', sa.String(length=20), nullable=False),
    sa.Column('amount', sa.Numeric(precision=15, scale=2), nullable=False),
    sa.Column('vendor_id', sa.Integer(), nullable=False),
    sa.Column('expiry_date', sa.DateTime(), nullable=True),
    sa.Column('is_redeemed', sa.Boolean(), nullable=False),
    sa.Column('redeemed_by_id', sa.Integer(), nullable=True),
    sa.Column('redeemed_at', sa.DateTime(), nullable=True),
    sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
    sa.Column('updated_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
    sa.ForeignKeyConstraint(['redeemed_by_id'], ['users.id'], ),
    sa.ForeignKeyConstraint(['vendor_id'], ['vendors.id'], ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_vouchers_code'), 'vouchers', ['code'], unique=True)
    op.create_index(op.f('ix_vouchers_id'), 'vouchers', ['id'], unique=False)
    op.create_index(op.f('ix_vouchers_is_redeemed'), 'vouchers', ['is_redeemed'], unique=False)
    op.create_index(op.f('ix_vouchers_redeemed_by_id'), 'vouchers', ['redeemed_by_id'], unique=False)
    op.create_index(op.f('ix_vouchers_vendor_id'), 'vouchers', ['vendor_id'], unique=False)
    op.create_table('cms_content_media',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('content_id', sa.Integer(), nullable=False),
    sa.Column('media_id', sa.Integer(), nullable=False),
    sa.Column('role', sa.String(length=50), nullable=False),
    sa.Column('display_order', sa.Integer(), nullable=False),
    sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
    sa.ForeignKeyConstraint(['content_id'], ['cms_content.id'], ),
    sa.ForeignKeyConstraint(['media_id'], ['cms_media.id'], ),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('content_id', 'media_id', 'role', name='uq_content_media_role')
    )
    op.create_index(op.f('ix_cms_content_media_content_id'), 'cms_content_media', ['content_id'], unique=False)
    op.create_index(op.f('ix_cms_content_media_id'), 'cms_content_media', ['id'], unique=False)
    op.create_index(op.f('ix_cms_content_media_media_id'), 'cms_content_media', ['media_id'], unique=False)
    op.create_table('cms_content_versions',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('content_id', sa.Integer(), nullable=False),
    sa.Column('version', sa.Integer(), nullable=False),
    sa.Column('snapshot_data', sa.JSON(), nullable=False),
    sa.Column('published_by', sa.Integer(), nullable=False),
    sa.Column('published_at', sa.DateTime(), nullable=False),
    sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
    sa.ForeignKeyConstraint(['content_id'], ['cms_content.id'], ),
    sa.ForeignKeyConstraint(['published_by'], ['users.id'], ),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('content_id', 'version', name='uq_content_version')
    )
    op.create_index(op.f('ix_cms_content_versions_content_id'), 'cms_content_versions', ['content_id'], unique=False)
    op.create_index(op.f('ix_cms_content_versions_id'), 'cms_content_versions', ['id'], unique=False)
    op.create_index('ix_content_versions_content_id_version', 'cms_content_versions', ['content_id', 'version'], unique=False)
    op.create_table('cms_content_visibility',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('content_id', sa.Integer(), nullable=False),
    sa.Column('is_public', sa.Boolean(), nullable=False),
    sa.Column('tenant_id', sa.Integer(), nullable=True),
    sa.Column('segment_criteria', sa.JSON(), nullable=True),
    sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
    sa.ForeignKeyConstraint(['content_id'], ['cms_content.id'], ),
    sa.ForeignKeyConstraint(['tenant_id'], ['vendors.id'], ),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_cms_content_visibility_content_id'), 'cms_content_visibility', ['content_id'], unique=False)
    op.create_index(op.f('ix_cms_content_visibility_id'), 'cms_content_visibility', ['id'], unique=False)
    op.create_index(op.f('ix_cms_content_visibility_tenant_id'), 'cms_content_visibility', ['tenant_id'], unique=False)
    op.create_table('cms_leads',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('source', sa.String(length=100), nullable=False),
    sa.Column('content_id', sa.Integer(), nullable=True),
    sa.Column('user_id', sa.Integer(), nullable=True),
    sa.Column('name', sa.String(length=255), nullable=False),
    sa.Column('email', sa.String(length=255), nullable=False),
    sa.Column('phone', sa.String(length=20), nullable=False),
    sa.Column('company', sa.String(length=255), nullable=True),
    sa.Column('designation', sa.String(length=100), nullable=True),
    sa.Column('message', sa.Text(), nullable=True),
    sa.Column('consent_given', sa.Boolean(), nullable=False),
    sa.Column('ip_address', sa.String(length=45), nullable=True),
    sa.Column('user_agent', sa.Text(), nullable=True),
    sa.Column('referrer', sa.String(length=500), nullable=True),
    sa.Column('utm_source', sa.String(length=100), nullable=True),
    sa.Column('utm_medium', sa.String(length=100), nullable=True),
    sa.Column('utm_campaign', sa.String(length=100), nullable=True),
    sa.Column('utm_term', sa.String(length=100), nullable=True),
    sa.Column('utm_content', sa.String(length=100), nullable=True),
    sa.Column('lead_score', sa.Integer(), nullable=False),
    sa.Column('enrichment_data', sa.JSON(), nullable=True),
    sa.Column('extra_metadata', sa.JSON(), nullable=True),
    sa.Column('status', sa.String(50), nullable=False),
    sa.Column('assigned_to', sa.Integer(), nullable=True),
    sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
    sa.Column('updated_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
    sa.ForeignKeyConstraint(['assigned_to'], ['users.id'], ),
    sa.ForeignKeyConstraint(['content_id'], ['cms_content.id'], ),
    sa.ForeignKeyConstraint(['user_id'], ['users.id'], ),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_cms_leads_assigned_to'), 'cms_leads', ['assigned_to'], unique=False)
    op.create_index(op.f('ix_cms_leads_content_id'), 'cms_leads', ['content_id'], unique=False)
    op.create_index(op.f('ix_cms_leads_created_at'), 'cms_leads', ['created_at'], unique=False)
    op.create_index(op.f('ix_cms_leads_email'), 'cms_leads', ['email'], unique=False)
    op.create_index(op.f('ix_cms_leads_id'), 'cms_leads', ['id'], unique=False)
    op.create_index(op.f('ix_cms_leads_source'), 'cms_leads', ['source'], unique=False)
    op.create_index(op.f('ix_cms_leads_status'), 'cms_leads', ['status'], unique=False)
    op.create_index(op.f('ix_cms_leads_user_id'), 'cms_leads', ['user_id'], unique=False)
    op.create_index('ix_leads_email_created_at', 'cms_leads', ['email', 'created_at'], unique=False)
    op.create_table('themes',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('theme_type', sa.String(50), nullable=False),
    sa.Column('vendor_id', sa.Integer(), nullable=True),
    sa.Column('created_by_user_id', sa.Integer(), nullable=False),
    sa.Column('title', sa.String(length=200), nullable=False),
    sa.Column('description', sa.Text(), nullable=False),
    sa.Column('slug', sa.String(length=250), nullable=False),
    sa.Column('meta_description', sa.String(length=300), nullable=True),
    sa.Column('meta_keywords', sa.String(length=500), nullable=True),
    sa.Column('og_image_url', sa.String(length=500), nullable=True),
    sa.Column('og_title', sa.String(length=200), nullable=True),
    sa.Column('og_description', sa.String(length=300), nullable=True),
    sa.Column('canonical_url', sa.String(length=500), nullable=True),
    sa.Column('status', sa.String(50), nullable=False),
    sa.Column('visibility', sa.String(50), nullable=False),
    sa.Column('selection_mode', sa.String(50), nullable=False),
    sa.Column('category_id', sa.Integer(), nullable=True),
    sa.Column('subcategory_id', sa.Integer(), nullable=True),
    sa.Column('campaign_start_date', sa.DateTime(), nullable=True),
    sa.Column('campaign_end_date', sa.DateTime(), nullable=True),
    sa.Column('banner_image_url', sa.String(length=500), nullable=True),
    sa.Column('display_order', sa.Integer(), nullable=False),
    sa.Column('is_featured', sa.Boolean(), nullable=False),
    sa.Column('version', sa.Integer(), nullable=False),
    sa.Column('parent_theme_id', sa.Integer(), nullable=True),
    sa.Column('extra_data', sa.JSON(), nullable=True),
    sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
    sa.Column('updated_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
    sa.Column('published_at', sa.DateTime(), nullable=True),
    sa.CheckConstraint("(theme_type = 'CAMPAIGN' AND campaign_start_date IS NOT NULL AND campaign_end_date IS NOT NULL) OR (theme_type != 'CAMPAIGN')", name='ck_campaign_has_dates'),
    sa.CheckConstraint("(theme_type = 'VENDOR' AND vendor_id IS NOT NULL) OR (theme_type != 'VENDOR')", name='ck_vendor_theme_has_vendor'),
    sa.CheckConstraint("(theme_type IN ('PLATFORM', 'CAMPAIGN') AND vendor_id IS NULL) OR (theme_type = 'VENDOR')", name='ck_platform_theme_no_vendor'),
    sa.ForeignKeyConstraint(['category_id'], ['categories.id'], ondelete='SET NULL'),
    sa.ForeignKeyConstraint(['created_by_user_id'], ['users.id'], ondelete='RESTRICT'),
    sa.ForeignKeyConstraint(['parent_theme_id'], ['themes.id'], ondelete='SET NULL'),
    sa.ForeignKeyConstraint(['subcategory_id'], ['subcategories.id'], ondelete='SET NULL'),
    sa.ForeignKeyConstraint(['vendor_id'], ['vendors.id'], ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_themes_campaign_dates', 'themes', ['campaign_start_date', 'campaign_end_date'], unique=False)
    op.create_index(op.f('ix_themes_created_at'), 'themes', ['created_at'], unique=False)
    op.create_index('ix_themes_featured', 'themes', ['is_featured', 'display_order'], unique=False)
    op.create_index(op.f('ix_themes_id'), 'themes', ['id'], unique=False)
    op.create_index(op.f('ix_themes_slug'), 'themes', ['slug'], unique=True)
    op.create_index(op.f('ix_themes_status'), 'themes', ['status'], unique=False)
    op.create_index(op.f('ix_themes_theme_type'), 'themes', ['theme_type'], unique=False)
    op.create_index('ix_themes_type_status', 'themes', ['theme_type', 'status'], unique=False)
    op.create_index(op.f('ix_themes_vendor_id'), 'themes', ['vendor_id'], unique=False)
    op.create_index('ix_themes_vendor_status', 'themes', ['vendor_id', 'status'], unique=False)
    op.create_table('cms_enquiries',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('lead_id', sa.Integer(), nullable=False),
    sa.Column('enquiry_type', sa.String(50), nullable=False),
    sa.Column('subject', sa.String(length=255), nullable=False),
    sa.Column('message', sa.Text(), nullable=False),
    sa.Column('budget_range', sa.String(length=50), nullable=True),
    sa.Column('timeline', sa.DateTime(), nullable=True),
    sa.Column('attachments', sa.JSON(), nullable=True),
    sa.Column('status', sa.String(50), nullable=False),
    sa.Column('assigned_to', sa.Integer(), nullable=True),
    sa.Column('response_count', sa.Integer(), nullable=False),
    sa.Column('last_response_at', sa.DateTime(), nullable=True),
    sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
    sa.Column('updated_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
    sa.ForeignKeyConstraint(['assigned_to'], ['users.id'], ),
    sa.ForeignKeyConstraint(['lead_id'], ['cms_leads.id'], ),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_cms_enquiries_assigned_to'), 'cms_enquiries', ['assigned_to'], unique=False)
    op.create_index(op.f('ix_cms_enquiries_created_at'), 'cms_enquiries', ['created_at'], unique=False)
    op.create_index(op.f('ix_cms_enquiries_enquiry_type'), 'cms_enquiries', ['enquiry_type'], unique=False)
    op.create_index(op.f('ix_cms_enquiries_id'), 'cms_enquiries', ['id'], unique=False)
    op.create_index(op.f('ix_cms_enquiries_lead_id'), 'cms_enquiries', ['lead_id'], unique=False)
    op.create_index(op.f('ix_cms_enquiries_status'), 'cms_enquiries', ['status'], unique=False)
    op.create_table('kits',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('order_id', sa.Integer(), nullable=False),
    sa.Column('theme_id', sa.Integer(), nullable=False),
    sa.Column('theme_version', sa.Integer(), nullable=False, comment='Theme version at order time'),
    sa.Column('theme_title', sa.String(length=200), nullable=False, comment='Theme title at order time'),
    sa.Column('theme_description', sa.Text(), nullable=False, comment='Theme description at order time'),
    sa.Column('subtotal', sa.Numeric(precision=10, scale=2), nullable=False, comment='Sum of product prices'),
    sa.Column('theme_discount', sa.Numeric(precision=10, scale=2), nullable=False, comment='Theme-level discount applied'),
    sa.Column('tax_amount', sa.Numeric(precision=10, scale=2), nullable=False, comment='Total tax (sum of product taxes)'),
    sa.Column('total', sa.Numeric(precision=10, scale=2), nullable=False, comment='Final total (subtotal - discount + tax)'),
    sa.Column('status', sa.String(50), nullable=False),
    sa.Column('requires_customization', sa.Boolean(), nullable=False),
    sa.Column('customization_approved_count', sa.Integer(), nullable=False),
    sa.Column('customization_rejected_count', sa.Integer(), nullable=False),
    sa.Column('extra_data', sa.JSON(), nullable=True),
    sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
    sa.Column('updated_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
    sa.ForeignKeyConstraint(['order_id'], ['orders.id'], ondelete='CASCADE'),
    sa.ForeignKeyConstraint(['theme_id'], ['themes.id'], ondelete='RESTRICT'),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_kits_created_at'), 'kits', ['created_at'], unique=False)
    op.create_index(op.f('ix_kits_id'), 'kits', ['id'], unique=False)
    op.create_index(op.f('ix_kits_order_id'), 'kits', ['order_id'], unique=False)
    op.create_index('ix_kits_order_status', 'kits', ['order_id', 'status'], unique=False)
    op.create_index(op.f('ix_kits_status'), 'kits', ['status'], unique=False)
    op.create_index('ix_kits_theme_created', 'kits', ['theme_id', 'created_at'], unique=False)
    op.create_index(op.f('ix_kits_theme_id'), 'kits', ['theme_id'], unique=False)
    op.create_table('theme_products',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('theme_id', sa.Integer(), nullable=False),
    sa.Column('product_id', sa.Integer(), nullable=False),
    sa.Column('display_order', sa.Integer(), nullable=False),
    sa.Column('is_excluded', sa.Boolean(), nullable=False, comment='For HYBRID mode: manually exclude category product'),
    sa.Column('added_by_user_id', sa.Integer(), nullable=False),
    sa.Column('added_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
    sa.ForeignKeyConstraint(['added_by_user_id'], ['users.id'], ondelete='RESTRICT'),
    sa.ForeignKeyConstraint(['product_id'], ['products.id'], ondelete='CASCADE'),
    sa.ForeignKeyConstraint(['theme_id'], ['themes.id'], ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('theme_id', 'product_id', name='uq_theme_product')
    )
    op.create_index(op.f('ix_theme_products_id'), 'theme_products', ['id'], unique=False)
    op.create_index(op.f('ix_theme_products_product_id'), 'theme_products', ['product_id'], unique=False)
    op.create_index(op.f('ix_theme_products_theme_id'), 'theme_products', ['theme_id'], unique=False)
    op.create_index('ix_theme_products_theme_order', 'theme_products', ['theme_id', 'display_order'], unique=False)
    op.create_table('theme_state_history',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('theme_id', sa.Integer(), nullable=False),
    sa.Column('from_status', sa.String(50), nullable=True),
    sa.Column('to_status', sa.String(50), nullable=False),
    sa.Column('changed_by_user_id', sa.Integer(), nullable=False),
    sa.Column('reason', sa.Text(), nullable=True),
    sa.Column('audit_metadata', sa.JSON(), nullable=True),
    sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
    sa.ForeignKeyConstraint(['changed_by_user_id'], ['users.id'], ondelete='RESTRICT'),
    sa.ForeignKeyConstraint(['theme_id'], ['themes.id'], ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_theme_state_history_created_at'), 'theme_state_history', ['created_at'], unique=False)
    op.create_index(op.f('ix_theme_state_history_id'), 'theme_state_history', ['id'], unique=False)
    op.create_index('ix_theme_state_history_theme_created', 'theme_state_history', ['theme_id', 'created_at'], unique=False)
    op.create_index(op.f('ix_theme_state_history_theme_id'), 'theme_state_history', ['theme_id'], unique=False)
    op.create_table('vendor_curations',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('vendor_id', sa.Integer(), nullable=False),
    sa.Column('product_id', sa.Integer(), nullable=False),
    sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
    sa.Column('created_by_id', sa.Integer(), nullable=False),
    sa.ForeignKeyConstraint(['product_id'], ['products.id'], ondelete='CASCADE'),
    sa.ForeignKeyConstraint(['vendor_id'], ['vendors.id'], ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id'),
    sa.UniqueConstraint('vendor_id', 'product_id', name='uq_vendor_product_curation')
    )
    op.create_index(op.f('ix_vendor_curations_id'), 'vendor_curations', ['id'], unique=False)
    op.create_index(op.f('ix_vendor_curations_product_id'), 'vendor_curations', ['product_id'], unique=False)
    op.create_index(op.f('ix_vendor_curations_vendor_id'), 'vendor_curations', ['vendor_id'], unique=False)
    op.create_table('stock_logs',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('variant_id', sa.Integer(), nullable=False),
    sa.Column('transaction_type', sa.String(50), nullable=False),
    sa.Column('change_amount', sa.Integer(), nullable=False),
    sa.Column('balance_after', sa.Integer(), nullable=False),
    sa.Column('reference_id', sa.String(length=255), nullable=True),
    sa.Column('reason', sa.Text(), nullable=True),
    sa.Column('performed_by_id', sa.Integer(), nullable=True),
    sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
    sa.ForeignKeyConstraint(['performed_by_id'], ['users.id'], ),
    sa.ForeignKeyConstraint(['variant_id'], ['product_variants.id'], ),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index(op.f('ix_stock_logs_created_at'), 'stock_logs', ['created_at'], unique=False)
    op.create_index(op.f('ix_stock_logs_id'), 'stock_logs', ['id'], unique=False)
    op.create_index(op.f('ix_stock_logs_reference_id'), 'stock_logs', ['reference_id'], unique=False)
    op.create_index(op.f('ix_stock_logs_transaction_type'), 'stock_logs', ['transaction_type'], unique=False)
    op.create_index(op.f('ix_stock_logs_variant_id'), 'stock_logs', ['variant_id'], unique=False)
    op.create_table('kit_items',
    sa.Column('id', sa.Integer(), nullable=False),
    sa.Column('kit_id', sa.Integer(), nullable=False),
    sa.Column('product_id', sa.Integer(), nullable=False),
    sa.Column('variant_id', sa.Integer(), nullable=True),
    sa.Column('product_name', sa.String(length=200), nullable=False, comment='Product name at order time'),
    sa.Column('product_sku', sa.String(length=100), nullable=True),
    sa.Column('variant_name', sa.String(length=200), nullable=True),
    sa.Column('unit_price', sa.Numeric(precision=10, scale=2), nullable=False, comment='Product price at order time'),
    sa.Column('tax_rate', sa.Numeric(precision=5, scale=2), nullable=False, comment='GST rate at order time'),
    sa.Column('tax_amount', sa.Numeric(precision=10, scale=2), nullable=False),
    sa.Column('total', sa.Numeric(precision=10, scale=2), nullable=False, comment='unit_price + tax_amount'),
    sa.Column('requires_customization', sa.Boolean(), nullable=False),
    sa.Column('customization_id', sa.Integer(), nullable=True),
    sa.Column('customization_status', sa.String(length=50), nullable=True, comment='Cached customization approval status'),
    sa.Column('display_order', sa.Integer(), nullable=False),
    sa.Column('extra_data', sa.JSON(), nullable=True),
    sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
    sa.ForeignKeyConstraint(['customization_id'], ['customizations.id'], ondelete='SET NULL'),
    sa.ForeignKeyConstraint(['kit_id'], ['kits.id'], ondelete='CASCADE'),
    sa.ForeignKeyConstraint(['product_id'], ['products.id'], ondelete='RESTRICT'),
    sa.ForeignKeyConstraint(['variant_id'], ['product_variants.id'], ondelete='RESTRICT'),
    sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_kit_items_customization', 'kit_items', ['customization_id'], unique=False)
    op.create_index(op.f('ix_kit_items_id'), 'kit_items', ['id'], unique=False)
    op.create_index(op.f('ix_kit_items_kit_id'), 'kit_items', ['kit_id'], unique=False)
    op.create_index('ix_kit_items_kit_order', 'kit_items', ['kit_id', 'display_order'], unique=False)
    op.create_index(op.f('ix_kit_items_product_id'), 'kit_items', ['product_id'], unique=False)

    op.drop_constraint(op.f('admin_profiles_user_id_key'), 'admin_profiles', type_='unique')
    op.drop_index(op.f('ix_admin_profiles_user_id'), table_name='admin_profiles')
    op.create_index(op.f('ix_admin_profiles_user_id'), 'admin_profiles', ['user_id'], unique=True)
    op.alter_column('audit_logs', 'ip_address',
               existing_type=sa.VARCHAR(length=45),
               type_=sa.String(length=50),
               existing_nullable=True)
    op.drop_index(op.f('ix_audit_logs_required_permission'), table_name='audit_logs')
    op.create_index('ix_audit_logs_user_created', 'audit_logs', ['user_id', 'created_at'], unique=False)
    op.create_foreign_key(None, 'audit_logs', 'users', ['user_id'], ['id'])
    op.create_index(op.f('ix_banner_clicks_banner_id'), 'banner_clicks', ['banner_id'], unique=False)
    op.alter_column('banners', 'position',
               existing_type=sa.VARCHAR(length=7),
               type_=sa.String(50),
               existing_nullable=False)
    op.alter_column('banners', 'status',
               existing_type=sa.VARCHAR(length=9),
               type_=sa.String(50),
               existing_nullable=False)
    op.create_index(op.f('ix_banners_position'), 'banners', ['position'], unique=False)
    op.create_index(op.f('ix_banners_status'), 'banners', ['status'], unique=False)
    op.alter_column('customization_approvals', 'decision',
               existing_type=sa.VARCHAR(length=50),
               type_=sa.String(50),
               existing_nullable=False)
    op.alter_column('customization_approvals', 'rejection_reason',
               existing_type=sa.VARCHAR(length=50),
               type_=sa.String(50),
               existing_nullable=True)
    op.add_column('customization_audit_logs', sa.Column('extra_data', sa.JSON(), nullable=True))
    op.alter_column('customization_audit_logs', 'old_status',
               existing_type=sa.VARCHAR(length=50),
               type_=sa.String(50),
               existing_nullable=True)
    op.alter_column('customization_audit_logs', 'new_status',
               existing_type=sa.VARCHAR(length=50),
               type_=sa.String(50),
               existing_nullable=True)
    op.drop_column('customization_audit_logs', 'metadata')
    op.add_column('customizations', sa.Column('extra_data', sa.JSON(), nullable=True))
    op.alter_column('customizations', 'content_type',
               existing_type=sa.VARCHAR(length=50),
               type_=sa.String(50),
               existing_nullable=False)
    op.alter_column('customizations', 'logo_file_format',
               existing_type=sa.VARCHAR(length=20),
               type_=sa.String(50),
               existing_nullable=True)
    op.alter_column('customizations', 'status',
               existing_type=sa.VARCHAR(length=50),
               type_=sa.String(50),
               existing_nullable=False,
               existing_server_default=sa.text("'DRAFT'::character varying"))
    op.drop_column('customizations', 'metadata')
    op.drop_constraint(op.f('employee_profiles_user_id_key'), 'employee_profiles', type_='unique')
    op.drop_index(op.f('ix_employee_profiles_user_id'), table_name='employee_profiles')
    op.create_index(op.f('ix_employee_profiles_user_id'), 'employee_profiles', ['user_id'], unique=True)
    op.alter_column('ledger_entries', 'id',
               existing_type=sa.BIGINT(),
               type_=sa.Integer(),
               existing_nullable=False,
               autoincrement=True)
    op.create_index(op.f('ix_ledger_entries_reason'), 'ledger_entries', ['reason'], unique=False)
    op.create_index(op.f('ix_ledger_entries_type'), 'ledger_entries', ['type'], unique=False)
    op.create_index('ix_ledger_reference', 'ledger_entries', ['reference'], unique=False)
    op.alter_column('newsletter_subscribers', 'source',
               existing_type=sa.VARCHAR(length=50),
               nullable=False)
    op.add_column('notification_logs', sa.Column('user_id', sa.Integer(), nullable=True))
    op.add_column('notification_logs', sa.Column('type', sa.String(50), nullable=False))
    op.add_column('notification_logs', sa.Column('recipient', sa.String(length=255), nullable=False))
    op.add_column('notification_logs', sa.Column('subject', sa.String(length=255), nullable=True))
    op.add_column('notification_logs', sa.Column('content', sa.Text(), nullable=True))
    op.drop_index(op.f('ix_notification_logs_event_id'), table_name='notification_logs')
    op.drop_index(op.f('ix_notification_logs_recipient_user_id'), table_name='notification_logs')
    op.create_index(op.f('ix_notification_logs_status'), 'notification_logs', ['status'], unique=False)
    op.create_index(op.f('ix_notification_logs_user_id'), 'notification_logs', ['user_id'], unique=False)
    op.drop_constraint(op.f('notification_logs_event_id_fkey'), 'notification_logs', type_='foreignkey')
    op.create_foreign_key(None, 'notification_logs', 'users', ['user_id'], ['id'])
    op.drop_column('notification_logs', 'channel')
    op.drop_column('notification_logs', 'db_content_snapshot')
    op.drop_column('notification_logs', 'recipient_email')
    op.drop_column('notification_logs', 'event_id')
    op.drop_column('notification_logs', 'recipient_user_id')
    op.drop_column('notification_logs', 'priority')
    op.drop_column('notification_logs', 'provider_message_id')
    op.drop_column('notification_logs', 'retry_count')
    op.drop_constraint(op.f('order_delivery_extensions_order_id_fkey'), 'order_delivery_extensions', type_='foreignkey')
    op.drop_constraint(op.f('order_delivery_extensions_requested_by_user_id_fkey'), 'order_delivery_extensions', type_='foreignkey')
    op.create_foreign_key(None, 'order_delivery_extensions', 'users', ['requested_by_user_id'], ['id'])
    op.create_foreign_key(None, 'order_delivery_extensions', 'orders', ['order_id'], ['id'])
    op.add_column('order_items', sa.Column('product_thumbnail_url', sa.String(length=500), nullable=True))
    op.add_column('order_items', sa.Column('variant_id', sa.Integer(), nullable=True))
    op.add_column('order_items', sa.Column('variant_attributes', sa.JSON(), nullable=True))
    op.add_column('order_items', sa.Column('extra_data', sa.JSON(), nullable=True))
    op.create_index(op.f('ix_order_items_variant_id'), 'order_items', ['variant_id'], unique=False)
    op.drop_constraint(op.f('order_items_product_id_fkey'), 'order_items', type_='foreignkey')
    op.drop_constraint(op.f('order_items_order_id_fkey'), 'order_items', type_='foreignkey')
    op.create_foreign_key(None, 'order_items', 'orders', ['order_id'], ['id'])
    op.create_foreign_key(None, 'order_items', 'products', ['product_id'], ['id'])
    op.create_foreign_key(None, 'order_items', 'product_variants', ['variant_id'], ['id'])
    op.drop_column('order_items', 'metadata')
    op.alter_column('order_payment_refunds', 'refund_reason',
               existing_type=sa.VARCHAR(length=50),
               type_=sa.String(50),
               existing_nullable=False)
    op.alter_column('order_payment_refunds', 'payment_method',
               existing_type=sa.VARCHAR(length=50),
               type_=sa.String(50),
               existing_nullable=False)
    op.alter_column('order_payment_refunds', 'refund_status',
               existing_type=sa.VARCHAR(length=50),
               type_=sa.String(50),
               existing_nullable=False,
               existing_server_default=sa.text("'PENDING'::character varying"))
    op.drop_constraint(op.f('order_payment_refunds_wallet_ledger_id_fkey'), 'order_payment_refunds', type_='foreignkey')
    op.drop_constraint(op.f('order_payment_refunds_processed_by_user_id_fkey'), 'order_payment_refunds', type_='foreignkey')
    op.drop_constraint(op.f('order_payment_refunds_order_id_fkey'), 'order_payment_refunds', type_='foreignkey')
    op.create_foreign_key(None, 'order_payment_refunds', 'ledger_entries', ['wallet_ledger_id'], ['id'])
    op.create_foreign_key(None, 'order_payment_refunds', 'orders', ['order_id'], ['id'])
    op.create_foreign_key(None, 'order_payment_refunds', 'users', ['processed_by_user_id'], ['id'])
    op.add_column('order_state_history', sa.Column('extra_data', sa.JSON(), nullable=True))
    op.alter_column('order_state_history', 'from_status',
               existing_type=sa.VARCHAR(length=50),
               type_=sa.String(50),
               existing_nullable=True)
    op.alter_column('order_state_history', 'to_status',
               existing_type=sa.VARCHAR(length=50),
               type_=sa.String(50),
               existing_nullable=False)
    op.drop_constraint(op.f('order_state_history_changed_by_user_id_fkey'), 'order_state_history', type_='foreignkey')
    op.drop_constraint(op.f('order_state_history_order_id_fkey'), 'order_state_history', type_='foreignkey')
    op.create_foreign_key(None, 'order_state_history', 'users', ['changed_by_user_id'], ['id'])
    op.create_foreign_key(None, 'order_state_history', 'orders', ['order_id'], ['id'])
    op.drop_column('order_state_history', 'metadata')
    op.add_column('orders', sa.Column('courier_name', sa.String(length=100), nullable=True))
    op.add_column('orders', sa.Column('tracking_number', sa.String(length=100), nullable=True))
    op.add_column('orders', sa.Column('tracking_url', sa.String(length=500), nullable=True))
    op.add_column('orders', sa.Column('completed_at', sa.DateTime(), nullable=True))
    op.add_column('orders', sa.Column('extra_data', sa.JSON(), nullable=True))
    op.alter_column('orders', 'status',
               existing_type=sa.VARCHAR(length=50),
               type_=sa.String(50),
               existing_nullable=False,
               existing_server_default=sa.text("'DRAFT'::character varying"))
    op.alter_column('orders', 'payment_method',
               existing_type=sa.VARCHAR(length=50),
               type_=sa.String(50),
               existing_nullable=False)
    op.alter_column('orders', 'payment_status',
               existing_type=sa.VARCHAR(length=50),
               type_=sa.String(50),
               existing_nullable=False,
               existing_server_default=sa.text("'PENDING'::character varying"))
    op.alter_column('orders', 'customization_approval_status',
               existing_type=sa.VARCHAR(length=50),
               type_=sa.String(50),
               existing_nullable=False,
               existing_server_default=sa.text("'NOT_REQUIRED'::character varying"))
    op.alter_column('orders', 'delivery_status',
               existing_type=sa.VARCHAR(length=50),
               type_=sa.String(50),
               existing_nullable=False,
               existing_server_default=sa.text("'NOT_DISPATCHED'::character varying"))
    op.alter_column('orders', 'refund_reason',
               existing_type=sa.VARCHAR(length=50),
               type_=sa.String(50),
               existing_nullable=True)
    op.create_index('ix_orders_delivery_status', 'orders', ['delivery_status', 'created_at'], unique=False)
    op.create_index('ix_orders_payment_status_created', 'orders', ['payment_status', 'created_at'], unique=False)
    op.create_index('ix_orders_user_created', 'orders', ['user_id', 'created_at'], unique=False)
    op.create_index('ix_orders_vendor_created', 'orders', ['vendor_id', 'created_at'], unique=False)
    op.drop_constraint(op.f('orders_user_id_fkey'), 'orders', type_='foreignkey')
    op.drop_constraint(op.f('orders_vendor_id_fkey'), 'orders', type_='foreignkey')
    op.drop_constraint(op.f('orders_customization_approved_by_user_id_fkey'), 'orders', type_='foreignkey')
    op.create_foreign_key(None, 'orders', 'users', ['customization_approved_by_user_id'], ['id'])
    op.create_foreign_key(None, 'orders', 'vendors', ['vendor_id'], ['id'])
    op.create_foreign_key(None, 'orders', 'users', ['user_id'], ['id'])
    op.drop_column('orders', 'metadata')
    pass
    op.alter_column('product_images', 'updated_at',
               existing_type=postgresql.TIMESTAMP(),
               nullable=False,
               existing_server_default=sa.text('now()'))
    op.alter_column('product_requests', 'status',
               existing_type=postgresql.ENUM('PENDING', 'APPROVED', 'REJECTED', 'CLARIFICATION_NEEDED', name='requeststatus'),
               type_=sa.String(50),
               existing_nullable=False)
    op.drop_constraint(op.f('product_specs_product_id_key'), 'product_specs', type_='unique')
    op.drop_index(op.f('ix_product_specs_product_id'), table_name='product_specs')
    op.create_index(op.f('ix_product_specs_product_id'), 'product_specs', ['product_id'], unique=True)
    op.alter_column('product_variants', 'stock',
               existing_type=sa.INTEGER(),
               nullable=False,
               existing_server_default=sa.text('0'))
    op.alter_column('product_variants', 'is_available',
               existing_type=sa.BOOLEAN(),
               nullable=False,
               existing_server_default=sa.text('true'))
    op.drop_constraint(op.f('uq_product_variant_combination'), 'product_variants', type_='unique')
    op.drop_index(op.f('ix_product_versions_product_version'), table_name='product_versions')
    op.alter_column('products', 'created_by_admin_id',
               existing_type=sa.INTEGER(),
               nullable=True)
    op.alter_column('products', 'subcategory_id',
               existing_type=sa.INTEGER(),
               nullable=False)
    op.alter_column('products', 'slug',
               existing_type=sa.VARCHAR(length=255),
               nullable=False)
    op.alter_column('products', 'meta_description',
               existing_type=sa.TEXT(),
               type_=sa.String(length=255),
               existing_nullable=True)
    op.drop_index(op.f('ix_products_subcategory_status'), table_name='products')
    op.drop_constraint(op.f('uq_products_slug'), 'products', type_='unique')
    op.drop_index(op.f('ix_products_slug'), table_name='products')
    op.create_index(op.f('ix_products_slug'), 'products', ['slug'], unique=True)
    op.drop_constraint(op.f('fk_products_created_by_admin_id_users'), 'products', type_='foreignkey')
    op.create_foreign_key(None, 'products', 'subcategories', ['subcategory_id'], ['id'])
    op.create_foreign_key(None, 'products', 'users', ['created_by_admin_id'], ['id'])
    op.drop_column('products', 'is_active')
    op.alter_column('security_audit_logs', 'event_type',
               existing_type=postgresql.ENUM('TENANT_VIOLATION', 'TENANT_MISMATCH', 'TENANT_CONTEXT_MISSING', 'VENDOR_SUSPENDED_ACCESS', 'UNAUTHORIZED_ACCESS', 'PERMISSION_DENIED', name='securityeventtype'),
               type_=sa.String(50),
               existing_nullable=False)
    op.add_column('stock_reservations', sa.Column('reserved_by_user_id', sa.Integer(), nullable=True))
    op.add_column('stock_reservations', sa.Column('released_at', sa.DateTime(), nullable=True))
    op.add_column('stock_reservations', sa.Column('updated_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False))
    op.create_index(op.f('ix_stock_reservations_created_at'), 'stock_reservations', ['created_at'], unique=False)
    op.create_index(op.f('ix_stock_reservations_expires_at'), 'stock_reservations', ['expires_at'], unique=False)
    op.create_index(op.f('ix_stock_reservations_status'), 'stock_reservations', ['status'], unique=False)
    op.drop_constraint(op.f('stock_reservations_order_id_fkey'), 'stock_reservations', type_='foreignkey')
    op.create_foreign_key(None, 'stock_reservations', 'users', ['reserved_by_user_id'], ['id'])
    pass
    op.alter_column('visual_proofs', 'status',
               existing_type=sa.VARCHAR(length=50),
               type_=sa.String(50),
               existing_nullable=False,
               existing_server_default=sa.text("'PENDING'::character varying"))
    op.create_index(op.f('ix_wallets_status'), 'wallets', ['status'], unique=False)
    op.create_index('ix_wallets_vendor_status', 'wallets', ['vendor_id', 'status'], unique=False)
    op.create_index('ix_wallets_vendor_type', 'wallets', ['vendor_id', 'wallet_type'], unique=False)
    op.create_index(op.f('ix_wallets_wallet_type'), 'wallets', ['wallet_type'], unique=False)
    op.drop_index(op.f('ix_order_customizations_id'), table_name='order_customizations')
    op.drop_index(op.f('ix_order_customizations_order_id'), table_name='order_customizations')
    op.drop_index(op.f('ix_order_customizations_order_item_id'), table_name='order_customizations')
    op.drop_table('order_customizations')
    op.drop_index(op.f('ix_option_values_option_id_value'), table_name='product_option_values')
    op.drop_index(op.f('ix_product_option_values_id'), table_name='product_option_values')
    op.drop_index(op.f('ix_product_option_values_option_id'), table_name='product_option_values')
    op.drop_table('product_option_values')
    op.drop_index(op.f('ix_subcategory_options_id'), table_name='subcategory_options')
    op.drop_index(op.f('ix_subcategory_options_option_id'), table_name='subcategory_options')
    op.drop_index(op.f('ix_subcategory_options_subcategory_id'), table_name='subcategory_options')
    op.drop_index(op.f('ix_subcategory_options_subcategory_option'), table_name='subcategory_options')
    op.drop_table('subcategory_options')
    op.drop_index(op.f('ix_product_options_id'), table_name='product_options')
    op.drop_index(op.f('ix_product_options_name'), table_name='product_options')
    op.drop_table('product_options')
    op.drop_index(op.f('ix_events_event_type'), table_name='events')
    op.drop_index(op.f('ix_events_id'), table_name='events')
    op.drop_index(op.f('ix_events_next_retry_at'), table_name='events')
    op.drop_index(op.f('ix_events_vendor_id'), table_name='events')
    op.drop_table('events')
    # ### end Alembic commands ###


def downgrade() -> None:
    """Downgrade schema."""
    # ### commands auto generated by Alembic - please adjust! ###
    op.drop_index(op.f('ix_wallets_wallet_type'), table_name='wallets')
    op.drop_index('ix_wallets_vendor_type', table_name='wallets')
    op.drop_index('ix_wallets_vendor_status', table_name='wallets')
    op.drop_index(op.f('ix_wallets_status'), table_name='wallets')
    op.alter_column('visual_proofs', 'status',
               existing_type=sa.String(50),
               type_=sa.VARCHAR(length=50),
               existing_nullable=False,
               existing_server_default=sa.text("'PENDING'::character varying"))
    op.create_unique_constraint(op.f('vendor_profiles_business_registration_number_key'), 'vendors', ['business_registration_number'], postgresql_nulls_not_distinct=False)
    op.drop_index(op.f('ix_vendor_profiles_id'), table_name='vendor_profiles')
    op.drop_index(op.f('ix_vendor_profiles_user_id'), table_name='vendor_profiles')
    op.create_index(op.f('ix_vendor_profiles_user_id'), 'vendor_profiles', ['user_id'], unique=False)
    op.create_unique_constraint(op.f('vendor_profiles_user_id_key'), 'vendor_profiles', ['user_id'], postgresql_nulls_not_distinct=False)
    op.create_unique_constraint(op.f('user_profiles_user_id_key'), 'user_profiles', ['user_id'], postgresql_nulls_not_distinct=False)
    op.drop_constraint(None, 'stock_reservations', type_='foreignkey')
    op.create_foreign_key(op.f('stock_reservations_order_id_fkey'), 'stock_reservations', 'orders', ['order_id'], ['id'])
    op.drop_index(op.f('ix_stock_reservations_status'), table_name='stock_reservations')
    op.drop_index(op.f('ix_stock_reservations_expires_at'), table_name='stock_reservations')
    op.drop_index(op.f('ix_stock_reservations_created_at'), table_name='stock_reservations')
    op.drop_column('stock_reservations', 'updated_at')
    op.drop_column('stock_reservations', 'released_at')
    op.drop_column('stock_reservations', 'reserved_by_user_id')
    op.alter_column('security_audit_logs', 'event_type',
               existing_type=sa.String(50),
               type_=postgresql.ENUM('TENANT_VIOLATION', 'TENANT_MISMATCH', 'TENANT_CONTEXT_MISSING', 'VENDOR_SUSPENDED_ACCESS', 'UNAUTHORIZED_ACCESS', 'PERMISSION_DENIED', name='securityeventtype'),
               existing_nullable=False)
    op.add_column('products', sa.Column('is_active', sa.BOOLEAN(), server_default=sa.text('true'), autoincrement=False, nullable=False))
    op.drop_constraint(None, 'products', type_='foreignkey')
    op.drop_constraint(None, 'products', type_='foreignkey')
    op.create_foreign_key(op.f('fk_products_created_by_admin_id_users'), 'products', 'users', ['created_by_admin_id'], ['id'], ondelete='SET NULL')
    op.drop_index(op.f('ix_products_slug'), table_name='products')
    op.create_index(op.f('ix_products_slug'), 'products', ['slug'], unique=False)
    op.create_unique_constraint(op.f('uq_products_slug'), 'products', ['slug'], postgresql_nulls_not_distinct=False)
    op.create_index(op.f('ix_products_subcategory_status'), 'products', ['subcategory_id', 'status'], unique=False)
    op.alter_column('products', 'meta_description',
               existing_type=sa.String(length=255),
               type_=sa.TEXT(),
               existing_nullable=True)
    op.alter_column('products', 'slug',
               existing_type=sa.VARCHAR(length=255),
               nullable=True)
    op.alter_column('products', 'subcategory_id',
               existing_type=sa.INTEGER(),
               nullable=True)
    op.alter_column('products', 'created_by_admin_id',
               existing_type=sa.INTEGER(),
               nullable=False)
    op.create_index(op.f('ix_product_versions_product_version'), 'product_versions', ['product_id', 'version'], unique=True)
    op.create_unique_constraint(op.f('uq_product_variant_combination'), 'product_variants', ['product_id', 'combination_hash'], postgresql_nulls_not_distinct=False)
    op.alter_column('product_variants', 'is_available',
               existing_type=sa.BOOLEAN(),
               nullable=True,
               existing_server_default=sa.text('true'))
    op.alter_column('product_variants', 'stock',
               existing_type=sa.INTEGER(),
               nullable=True,
               existing_server_default=sa.text('0'))
    op.drop_index(op.f('ix_product_specs_product_id'), table_name='product_specs')
    op.create_index(op.f('ix_product_specs_product_id'), 'product_specs', ['product_id'], unique=False)
    op.create_unique_constraint(op.f('product_specs_product_id_key'), 'product_specs', ['product_id'], postgresql_nulls_not_distinct=False)
    op.alter_column('product_requests', 'status',
               existing_type=sa.String(50),
               type_=postgresql.ENUM('PENDING', 'APPROVED', 'REJECTED', 'CLARIFICATION_NEEDED', name='requeststatus'),
               existing_nullable=False)
    op.alter_column('product_images', 'updated_at',
               existing_type=postgresql.TIMESTAMP(),
               nullable=True,
               existing_server_default=sa.text('now()'))
    op.drop_column('product_images', 'height')
    op.drop_column('product_images', 'width')
    op.drop_column('product_images', 'file_size')
    op.drop_column('product_images', 'thumbnail_url')
    op.add_column('orders', sa.Column('metadata', postgresql.JSON(astext_type=sa.Text()), autoincrement=False, nullable=True))
    op.drop_constraint(None, 'orders', type_='foreignkey')
    op.drop_constraint(None, 'orders', type_='foreignkey')
    op.drop_constraint(None, 'orders', type_='foreignkey')
    op.create_foreign_key(op.f('orders_customization_approved_by_user_id_fkey'), 'orders', 'users', ['customization_approved_by_user_id'], ['id'], ondelete='SET NULL')
    op.create_foreign_key(op.f('orders_vendor_id_fkey'), 'orders', 'vendors', ['vendor_id'], ['id'], ondelete='RESTRICT')
    op.create_foreign_key(op.f('orders_user_id_fkey'), 'orders', 'users', ['user_id'], ['id'], ondelete='RESTRICT')
    op.drop_index('ix_orders_vendor_created', table_name='orders')
    op.drop_index('ix_orders_user_created', table_name='orders')
    op.drop_index('ix_orders_payment_status_created', table_name='orders')
    op.drop_index('ix_orders_delivery_status', table_name='orders')
    op.alter_column('orders', 'refund_reason',
               existing_type=sa.String(50),
               type_=sa.VARCHAR(length=50),
               existing_nullable=True)
    op.alter_column('orders', 'delivery_status',
               existing_type=sa.String(50),
               type_=sa.VARCHAR(length=50),
               existing_nullable=False,
               existing_server_default=sa.text("'NOT_DISPATCHED'::character varying"))
    op.alter_column('orders', 'customization_approval_status',
               existing_type=sa.String(50),
               type_=sa.VARCHAR(length=50),
               existing_nullable=False,
               existing_server_default=sa.text("'NOT_REQUIRED'::character varying"))
    op.alter_column('orders', 'payment_status',
               existing_type=sa.String(50),
               type_=sa.VARCHAR(length=50),
               existing_nullable=False,
               existing_server_default=sa.text("'PENDING'::character varying"))
    op.alter_column('orders', 'payment_method',
               existing_type=sa.String(50),
               type_=sa.VARCHAR(length=50),
               existing_nullable=False)
    op.alter_column('orders', 'status',
               existing_type=sa.String(50),
               type_=sa.VARCHAR(length=50),
               existing_nullable=False,
               existing_server_default=sa.text("'DRAFT'::character varying"))
    op.drop_column('orders', 'extra_data')
    op.drop_column('orders', 'completed_at')
    op.drop_column('orders', 'tracking_url')
    op.drop_column('orders', 'tracking_number')
    op.drop_column('orders', 'courier_name')
    op.add_column('order_state_history', sa.Column('metadata', postgresql.JSON(astext_type=sa.Text()), autoincrement=False, nullable=True))
    op.drop_constraint(None, 'order_state_history', type_='foreignkey')
    op.drop_constraint(None, 'order_state_history', type_='foreignkey')
    op.create_foreign_key(op.f('order_state_history_order_id_fkey'), 'order_state_history', 'orders', ['order_id'], ['id'], ondelete='CASCADE')
    op.create_foreign_key(op.f('order_state_history_changed_by_user_id_fkey'), 'order_state_history', 'users', ['changed_by_user_id'], ['id'], ondelete='RESTRICT')
    op.alter_column('order_state_history', 'to_status',
               existing_type=sa.String(50),
               type_=sa.VARCHAR(length=50),
               existing_nullable=False)
    op.alter_column('order_state_history', 'from_status',
               existing_type=sa.String(50),
               type_=sa.VARCHAR(length=50),
               existing_nullable=True)
    op.drop_column('order_state_history', 'extra_data')
    op.drop_constraint(None, 'order_payment_refunds', type_='foreignkey')
    op.drop_constraint(None, 'order_payment_refunds', type_='foreignkey')
    op.drop_constraint(None, 'order_payment_refunds', type_='foreignkey')
    op.create_foreign_key(op.f('order_payment_refunds_order_id_fkey'), 'order_payment_refunds', 'orders', ['order_id'], ['id'], ondelete='CASCADE')
    op.create_foreign_key(op.f('order_payment_refunds_processed_by_user_id_fkey'), 'order_payment_refunds', 'users', ['processed_by_user_id'], ['id'], ondelete='RESTRICT')
    op.create_foreign_key(op.f('order_payment_refunds_wallet_ledger_id_fkey'), 'order_payment_refunds', 'ledger_entries', ['wallet_ledger_id'], ['id'], ondelete='SET NULL')
    op.alter_column('order_payment_refunds', 'refund_status',
               existing_type=sa.String(50),
               type_=sa.VARCHAR(length=50),
               existing_nullable=False,
               existing_server_default=sa.text("'PENDING'::character varying"))
    op.alter_column('order_payment_refunds', 'payment_method',
               existing_type=sa.String(50),
               type_=sa.VARCHAR(length=50),
               existing_nullable=False)
    op.alter_column('order_payment_refunds', 'refund_reason',
               existing_type=sa.String(50),
               type_=sa.VARCHAR(length=50),
               existing_nullable=False)
    op.add_column('order_items', sa.Column('metadata', postgresql.JSON(astext_type=sa.Text()), autoincrement=False, nullable=True))
    op.drop_constraint(None, 'order_items', type_='foreignkey')
    op.drop_constraint(None, 'order_items', type_='foreignkey')
    op.drop_constraint(None, 'order_items', type_='foreignkey')
    op.create_foreign_key(op.f('order_items_order_id_fkey'), 'order_items', 'orders', ['order_id'], ['id'], ondelete='CASCADE')
    op.create_foreign_key(op.f('order_items_product_id_fkey'), 'order_items', 'products', ['product_id'], ['id'], ondelete='RESTRICT')
    op.drop_index(op.f('ix_order_items_variant_id'), table_name='order_items')
    op.drop_column('order_items', 'extra_data')
    op.drop_column('order_items', 'variant_attributes')
    op.drop_column('order_items', 'variant_id')
    op.drop_column('order_items', 'product_thumbnail_url')
    op.drop_constraint(None, 'order_delivery_extensions', type_='foreignkey')
    op.drop_constraint(None, 'order_delivery_extensions', type_='foreignkey')
    op.create_foreign_key(op.f('order_delivery_extensions_requested_by_user_id_fkey'), 'order_delivery_extensions', 'users', ['requested_by_user_id'], ['id'], ondelete='RESTRICT')
    op.create_foreign_key(op.f('order_delivery_extensions_order_id_fkey'), 'order_delivery_extensions', 'orders', ['order_id'], ['id'], ondelete='CASCADE')
    op.add_column('notification_logs', sa.Column('retry_count', sa.INTEGER(), server_default=sa.text('0'), autoincrement=False, nullable=False))
    op.add_column('notification_logs', sa.Column('provider_message_id', sa.VARCHAR(length=255), autoincrement=False, nullable=True))
    op.add_column('notification_logs', sa.Column('priority', postgresql.ENUM('LOW', 'MEDIUM', 'HIGH', 'CRITICAL', name='notificationpriority'), server_default=sa.text("'MEDIUM'::notificationpriority"), autoincrement=False, nullable=False))
    op.add_column('notification_logs', sa.Column('recipient_user_id', sa.INTEGER(), autoincrement=False, nullable=True))
    op.add_column('notification_logs', sa.Column('event_id', sa.VARCHAR(length=26), autoincrement=False, nullable=False))
    op.add_column('notification_logs', sa.Column('recipient_email', sa.VARCHAR(length=255), autoincrement=False, nullable=True))
    op.add_column('notification_logs', sa.Column('db_content_snapshot', postgresql.JSON(astext_type=sa.Text()), autoincrement=False, nullable=True))
    op.add_column('notification_logs', sa.Column('channel', postgresql.ENUM('EMAIL', 'IN_APP', 'WEBHOOK', name='notificationchannel'), autoincrement=False, nullable=False))
    op.drop_constraint(None, 'notification_logs', type_='foreignkey')
    op.create_foreign_key(op.f('notification_logs_event_id_fkey'), 'notification_logs', 'events', ['event_id'], ['id'])
    op.drop_index(op.f('ix_notification_logs_user_id'), table_name='notification_logs')
    op.drop_index(op.f('ix_notification_logs_status'), table_name='notification_logs')
    op.create_index(op.f('ix_notification_logs_recipient_user_id'), 'notification_logs', ['recipient_user_id'], unique=False)
    op.create_index(op.f('ix_notification_logs_event_id'), 'notification_logs', ['event_id'], unique=False)
    op.drop_column('notification_logs', 'content')
    op.drop_column('notification_logs', 'subject')
    op.drop_column('notification_logs', 'recipient')
    op.drop_column('notification_logs', 'type')
    op.drop_column('notification_logs', 'user_id')
    op.alter_column('newsletter_subscribers', 'source',
               existing_type=sa.VARCHAR(length=50),
               nullable=True)
    op.drop_index('ix_ledger_reference', table_name='ledger_entries')
    op.drop_index(op.f('ix_ledger_entries_type'), table_name='ledger_entries')
    op.drop_index(op.f('ix_ledger_entries_reason'), table_name='ledger_entries')
    op.alter_column('ledger_entries', 'id',
               existing_type=sa.Integer(),
               type_=sa.BIGINT(),
               existing_nullable=False,
               autoincrement=True)
    op.drop_index(op.f('ix_employee_profiles_user_id'), table_name='employee_profiles')
    op.create_index(op.f('ix_employee_profiles_user_id'), 'employee_profiles', ['user_id'], unique=False)
    op.create_unique_constraint(op.f('employee_profiles_user_id_key'), 'employee_profiles', ['user_id'], postgresql_nulls_not_distinct=False)
    op.add_column('customizations', sa.Column('metadata', postgresql.JSON(astext_type=sa.Text()), autoincrement=False, nullable=True))
    op.alter_column('customizations', 'status',
               existing_type=sa.String(50),
               type_=sa.VARCHAR(length=50),
               existing_nullable=False,
               existing_server_default=sa.text("'DRAFT'::character varying"))
    op.alter_column('customizations', 'logo_file_format',
               existing_type=sa.String(50),
               type_=sa.VARCHAR(length=20),
               existing_nullable=True)
    op.alter_column('customizations', 'content_type',
               existing_type=sa.String(50),
               type_=sa.VARCHAR(length=50),
               existing_nullable=False)
    op.drop_column('customizations', 'extra_data')
    op.add_column('customization_audit_logs', sa.Column('metadata', postgresql.JSON(astext_type=sa.Text()), autoincrement=False, nullable=True))
    op.alter_column('customization_audit_logs', 'new_status',
               existing_type=sa.String(50),
               type_=sa.VARCHAR(length=50),
               existing_nullable=True)
    op.alter_column('customization_audit_logs', 'old_status',
               existing_type=sa.String(50),
               type_=sa.VARCHAR(length=50),
               existing_nullable=True)
    op.drop_column('customization_audit_logs', 'extra_data')
    op.alter_column('customization_approvals', 'rejection_reason',
               existing_type=sa.String(50),
               type_=sa.VARCHAR(length=50),
               existing_nullable=True)
    op.alter_column('customization_approvals', 'decision',
               existing_type=sa.String(50),
               type_=sa.VARCHAR(length=50),
               existing_nullable=False)
    op.drop_index(op.f('ix_banners_status'), table_name='banners')
    op.drop_index(op.f('ix_banners_position'), table_name='banners')
    op.alter_column('banners', 'status',
               existing_type=sa.String(50),
               type_=sa.VARCHAR(length=9),
               existing_nullable=False)
    op.alter_column('banners', 'position',
               existing_type=sa.String(50),
               type_=sa.VARCHAR(length=7),
               existing_nullable=False)
    op.drop_index(op.f('ix_banner_clicks_banner_id'), table_name='banner_clicks')
    op.drop_constraint(None, 'audit_logs', type_='foreignkey')
    op.drop_index('ix_audit_logs_user_created', table_name='audit_logs')
    op.create_index(op.f('ix_audit_logs_required_permission'), 'audit_logs', ['required_permission'], unique=False)
    op.alter_column('audit_logs', 'ip_address',
               existing_type=sa.String(length=50),
               type_=sa.VARCHAR(length=45),
               existing_nullable=True)
    op.drop_index(op.f('ix_admin_profiles_user_id'), table_name='admin_profiles')
    op.create_index(op.f('ix_admin_profiles_user_id'), 'admin_profiles', ['user_id'], unique=False)
    op.create_unique_constraint(op.f('admin_profiles_user_id_key'), 'admin_profiles', ['user_id'], postgresql_nulls_not_distinct=False)
    op.create_table('subcategory_options',
    sa.Column('id', sa.INTEGER(), autoincrement=True, nullable=False),
    sa.Column('subcategory_id', sa.INTEGER(), autoincrement=False, nullable=False),
    sa.Column('option_id', sa.INTEGER(), autoincrement=False, nullable=False),
    sa.Column('is_required', sa.BOOLEAN(), server_default=sa.text('true'), autoincrement=False, nullable=False),
    sa.Column('display_order', sa.INTEGER(), server_default=sa.text('0'), autoincrement=False, nullable=False),
    sa.Column('created_at', postgresql.TIMESTAMP(), server_default=sa.text('now()'), autoincrement=False, nullable=False),
    sa.ForeignKeyConstraint(['option_id'], ['product_options.id'], name=op.f('subcategory_options_option_id_fkey'), ondelete='CASCADE'),
    sa.ForeignKeyConstraint(['subcategory_id'], ['subcategories.id'], name=op.f('subcategory_options_subcategory_id_fkey'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id', name=op.f('subcategory_options_pkey')),
    sa.UniqueConstraint('subcategory_id', 'option_id', name=op.f('uq_subcategory_option'), postgresql_include=[], postgresql_nulls_not_distinct=False)
    )
    op.create_index(op.f('ix_subcategory_options_subcategory_option'), 'subcategory_options', ['subcategory_id', 'option_id'], unique=False)
    op.create_index(op.f('ix_subcategory_options_subcategory_id'), 'subcategory_options', ['subcategory_id'], unique=False)
    op.create_index(op.f('ix_subcategory_options_option_id'), 'subcategory_options', ['option_id'], unique=False)
    op.create_index(op.f('ix_subcategory_options_id'), 'subcategory_options', ['id'], unique=False)
    op.create_table('events',
    sa.Column('id', sa.VARCHAR(length=26), autoincrement=False, nullable=False),
    sa.Column('event_type', sa.VARCHAR(length=100), autoincrement=False, nullable=False),
    sa.Column('source_module', sa.VARCHAR(length=50), autoincrement=False, nullable=False),
    sa.Column('vendor_id', sa.INTEGER(), autoincrement=False, nullable=True),
    sa.Column('actor_id', sa.INTEGER(), autoincrement=False, nullable=True),
    sa.Column('actor_type', sa.VARCHAR(length=20), autoincrement=False, nullable=False),
    sa.Column('payload', postgresql.JSON(astext_type=sa.Text()), autoincrement=False, nullable=False),
    sa.Column('status', postgresql.ENUM('PENDING', 'PROCESSING', 'PROCESSED', 'FAILED', 'RETRY_PENDING', 'DEAD_LETTER', name='eventstatus'), server_default=sa.text("'PENDING'::eventstatus"), autoincrement=False, nullable=False),
    sa.Column('processing_attempts', sa.INTEGER(), server_default=sa.text('0'), autoincrement=False, nullable=False),
    sa.Column('last_error', sa.TEXT(), autoincrement=False, nullable=True),
    sa.Column('next_retry_at', postgresql.TIMESTAMP(), autoincrement=False, nullable=True),
    sa.Column('occurred_at', postgresql.TIMESTAMP(), server_default=sa.text('CURRENT_TIMESTAMP'), autoincrement=False, nullable=False),
    sa.Column('processed_at', postgresql.TIMESTAMP(), autoincrement=False, nullable=True),
    sa.PrimaryKeyConstraint('id', name=op.f('events_pkey'))
    )
    op.create_index(op.f('ix_events_vendor_id'), 'events', ['vendor_id'], unique=False)
    op.create_index(op.f('ix_events_next_retry_at'), 'events', ['next_retry_at'], unique=False)
    op.create_index(op.f('ix_events_id'), 'events', ['id'], unique=False)
    op.create_index(op.f('ix_events_event_type'), 'events', ['event_type'], unique=False)
    op.create_table('product_options',
    sa.Column('id', sa.INTEGER(), autoincrement=True, nullable=False),
    sa.Column('name', sa.VARCHAR(length=100), autoincrement=False, nullable=False),
    sa.Column('display_order', sa.INTEGER(), autoincrement=False, nullable=False),
    sa.Column('created_at', postgresql.TIMESTAMP(), server_default=sa.text('now()'), autoincrement=False, nullable=False),
    sa.Column('updated_at', postgresql.TIMESTAMP(), server_default=sa.text('now()'), autoincrement=False, nullable=False),
    sa.PrimaryKeyConstraint('id', name=op.f('product_options_pkey')),
    sa.UniqueConstraint('name', name=op.f('uq_product_option_name'), postgresql_include=[], postgresql_nulls_not_distinct=False)
    )
    op.create_index(op.f('ix_product_options_name'), 'product_options', ['name'], unique=True)
    op.create_index(op.f('ix_product_options_id'), 'product_options', ['id'], unique=False)
    op.create_table('product_option_values',
    sa.Column('id', sa.INTEGER(), autoincrement=True, nullable=False),
    sa.Column('option_id', sa.INTEGER(), autoincrement=False, nullable=False),
    sa.Column('value', sa.VARCHAR(length=100), autoincrement=False, nullable=False),
    sa.Column('display_order', sa.INTEGER(), autoincrement=False, nullable=False),
    sa.Column('created_at', postgresql.TIMESTAMP(), server_default=sa.text('now()'), autoincrement=False, nullable=False),
    sa.ForeignKeyConstraint(['option_id'], ['product_options.id'], name=op.f('product_option_values_option_id_fkey'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id', name=op.f('product_option_values_pkey')),
    sa.UniqueConstraint('option_id', 'value', name=op.f('uq_option_value'), postgresql_include=[], postgresql_nulls_not_distinct=False)
    )
    op.create_index(op.f('ix_product_option_values_option_id'), 'product_option_values', ['option_id'], unique=False)
    op.create_index(op.f('ix_product_option_values_id'), 'product_option_values', ['id'], unique=False)
    op.create_index(op.f('ix_option_values_option_id_value'), 'product_option_values', ['option_id', 'value'], unique=False)
    op.create_table('order_customizations',
    sa.Column('id', sa.INTEGER(), autoincrement=True, nullable=False),
    sa.Column('order_id', sa.INTEGER(), autoincrement=False, nullable=False),
    sa.Column('order_item_id', sa.INTEGER(), autoincrement=False, nullable=False),
    sa.Column('customization_fields', postgresql.JSON(astext_type=sa.Text()), autoincrement=False, nullable=False),
    sa.Column('uploaded_files', postgresql.JSON(astext_type=sa.Text()), autoincrement=False, nullable=True),
    sa.Column('approval_status', sa.VARCHAR(length=50), server_default=sa.text("'PENDING'::character varying"), autoincrement=False, nullable=False),
    sa.Column('approved_by_user_id', sa.INTEGER(), autoincrement=False, nullable=True),
    sa.Column('approved_at', postgresql.TIMESTAMP(), autoincrement=False, nullable=True),
    sa.Column('rejection_reason', sa.TEXT(), autoincrement=False, nullable=True),
    sa.Column('created_at', postgresql.TIMESTAMP(), server_default=sa.text('CURRENT_TIMESTAMP'), autoincrement=False, nullable=False),
    sa.Column('frozen_at', postgresql.TIMESTAMP(), autoincrement=False, nullable=True),
    sa.ForeignKeyConstraint(['approved_by_user_id'], ['users.id'], name=op.f('order_customizations_approved_by_user_id_fkey'), ondelete='SET NULL'),
    sa.ForeignKeyConstraint(['order_id'], ['orders.id'], name=op.f('order_customizations_order_id_fkey'), ondelete='CASCADE'),
    sa.ForeignKeyConstraint(['order_item_id'], ['order_items.id'], name=op.f('order_customizations_order_item_id_fkey'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('id', name=op.f('order_customizations_pkey'))
    )
    op.create_index(op.f('ix_order_customizations_order_item_id'), 'order_customizations', ['order_item_id'], unique=False)
    op.create_index(op.f('ix_order_customizations_order_id'), 'order_customizations', ['order_id'], unique=False)
    op.create_index(op.f('ix_order_customizations_id'), 'order_customizations', ['id'], unique=False)
    op.drop_index(op.f('ix_kit_items_product_id'), table_name='kit_items')
    op.drop_index('ix_kit_items_kit_order', table_name='kit_items')
    op.drop_index(op.f('ix_kit_items_kit_id'), table_name='kit_items')
    op.drop_index(op.f('ix_kit_items_id'), table_name='kit_items')
    op.drop_index('ix_kit_items_customization', table_name='kit_items')
    op.drop_table('kit_items')
    op.drop_index(op.f('ix_stock_logs_variant_id'), table_name='stock_logs')
    op.drop_index(op.f('ix_stock_logs_transaction_type'), table_name='stock_logs')
    op.drop_index(op.f('ix_stock_logs_reference_id'), table_name='stock_logs')
    op.drop_index(op.f('ix_stock_logs_id'), table_name='stock_logs')
    op.drop_index(op.f('ix_stock_logs_created_at'), table_name='stock_logs')
    op.drop_table('stock_logs')
    op.drop_index(op.f('ix_vendor_curations_vendor_id'), table_name='vendor_curations')
    op.drop_index(op.f('ix_vendor_curations_product_id'), table_name='vendor_curations')
    op.drop_index(op.f('ix_vendor_curations_id'), table_name='vendor_curations')
    op.drop_table('vendor_curations')
    op.drop_index(op.f('ix_theme_state_history_theme_id'), table_name='theme_state_history')
    op.drop_index('ix_theme_state_history_theme_created', table_name='theme_state_history')
    op.drop_index(op.f('ix_theme_state_history_id'), table_name='theme_state_history')
    op.drop_index(op.f('ix_theme_state_history_created_at'), table_name='theme_state_history')
    op.drop_table('theme_state_history')
    op.drop_index('ix_theme_products_theme_order', table_name='theme_products')
    op.drop_index(op.f('ix_theme_products_theme_id'), table_name='theme_products')
    op.drop_index(op.f('ix_theme_products_product_id'), table_name='theme_products')
    op.drop_index(op.f('ix_theme_products_id'), table_name='theme_products')
    op.drop_table('theme_products')
    op.drop_index(op.f('ix_kits_theme_id'), table_name='kits')
    op.drop_index('ix_kits_theme_created', table_name='kits')
    op.drop_index(op.f('ix_kits_status'), table_name='kits')
    op.drop_index('ix_kits_order_status', table_name='kits')
    op.drop_index(op.f('ix_kits_order_id'), table_name='kits')
    op.drop_index(op.f('ix_kits_id'), table_name='kits')
    op.drop_index(op.f('ix_kits_created_at'), table_name='kits')
    op.drop_table('kits')
    op.drop_index(op.f('ix_cms_enquiries_status'), table_name='cms_enquiries')
    op.drop_index(op.f('ix_cms_enquiries_lead_id'), table_name='cms_enquiries')
    op.drop_index(op.f('ix_cms_enquiries_id'), table_name='cms_enquiries')
    op.drop_index(op.f('ix_cms_enquiries_enquiry_type'), table_name='cms_enquiries')
    op.drop_index(op.f('ix_cms_enquiries_created_at'), table_name='cms_enquiries')
    op.drop_index(op.f('ix_cms_enquiries_assigned_to'), table_name='cms_enquiries')
    op.drop_table('cms_enquiries')
    op.drop_index('ix_themes_vendor_status', table_name='themes')
    op.drop_index(op.f('ix_themes_vendor_id'), table_name='themes')
    op.drop_index('ix_themes_type_status', table_name='themes')
    op.drop_index(op.f('ix_themes_theme_type'), table_name='themes')
    op.drop_index(op.f('ix_themes_status'), table_name='themes')
    op.drop_index(op.f('ix_themes_slug'), table_name='themes')
    op.drop_index(op.f('ix_themes_id'), table_name='themes')
    op.drop_index('ix_themes_featured', table_name='themes')
    op.drop_index(op.f('ix_themes_created_at'), table_name='themes')
    op.drop_index('ix_themes_campaign_dates', table_name='themes')
    op.drop_table('themes')
    op.drop_index('ix_leads_email_created_at', table_name='cms_leads')
    op.drop_index(op.f('ix_cms_leads_user_id'), table_name='cms_leads')
    op.drop_index(op.f('ix_cms_leads_status'), table_name='cms_leads')
    op.drop_index(op.f('ix_cms_leads_source'), table_name='cms_leads')
    op.drop_index(op.f('ix_cms_leads_id'), table_name='cms_leads')
    op.drop_index(op.f('ix_cms_leads_email'), table_name='cms_leads')
    op.drop_index(op.f('ix_cms_leads_created_at'), table_name='cms_leads')
    op.drop_index(op.f('ix_cms_leads_content_id'), table_name='cms_leads')
    op.drop_index(op.f('ix_cms_leads_assigned_to'), table_name='cms_leads')
    op.drop_table('cms_leads')
    op.drop_index(op.f('ix_cms_content_visibility_tenant_id'), table_name='cms_content_visibility')
    op.drop_index(op.f('ix_cms_content_visibility_id'), table_name='cms_content_visibility')
    op.drop_index(op.f('ix_cms_content_visibility_content_id'), table_name='cms_content_visibility')
    op.drop_table('cms_content_visibility')
    op.drop_index('ix_content_versions_content_id_version', table_name='cms_content_versions')
    op.drop_index(op.f('ix_cms_content_versions_id'), table_name='cms_content_versions')
    op.drop_index(op.f('ix_cms_content_versions_content_id'), table_name='cms_content_versions')
    op.drop_table('cms_content_versions')
    op.drop_index(op.f('ix_cms_content_media_media_id'), table_name='cms_content_media')
    op.drop_index(op.f('ix_cms_content_media_id'), table_name='cms_content_media')
    op.drop_index(op.f('ix_cms_content_media_content_id'), table_name='cms_content_media')
    op.drop_table('cms_content_media')
    op.drop_index(op.f('ix_vouchers_vendor_id'), table_name='vouchers')
    op.drop_index(op.f('ix_vouchers_redeemed_by_id'), table_name='vouchers')
    op.drop_index(op.f('ix_vouchers_is_redeemed'), table_name='vouchers')
    op.drop_index(op.f('ix_vouchers_id'), table_name='vouchers')
    op.drop_index(op.f('ix_vouchers_code'), table_name='vouchers')
    op.drop_table('vouchers')
    op.drop_index(op.f('ix_voucher_purchase_requests_vendor_id'), table_name='voucher_purchase_requests')
    op.drop_index(op.f('ix_voucher_purchase_requests_status'), table_name='voucher_purchase_requests')
    op.drop_index(op.f('ix_voucher_purchase_requests_id'), table_name='voucher_purchase_requests')
    op.drop_table('voucher_purchase_requests')
    op.drop_index(op.f('ix_cms_media_uploaded_by'), table_name='cms_media')
    op.drop_index(op.f('ix_cms_media_status'), table_name='cms_media')
    op.drop_index(op.f('ix_cms_media_media_type'), table_name='cms_media')
    op.drop_index(op.f('ix_cms_media_id'), table_name='cms_media')
    op.drop_table('cms_media')
    op.drop_index(op.f('ix_cms_content_status'), table_name='cms_content')
    op.drop_index(op.f('ix_cms_content_slug'), table_name='cms_content')
    op.drop_index(op.f('ix_cms_content_scheduled_unpublish_at'), table_name='cms_content')
    op.drop_index(op.f('ix_cms_content_scheduled_publish_at'), table_name='cms_content')
    op.drop_index(op.f('ix_cms_content_id'), table_name='cms_content')
    op.drop_index(op.f('ix_cms_content_created_by'), table_name='cms_content')
    op.drop_index(op.f('ix_cms_content_content_type'), table_name='cms_content')
    op.drop_table('cms_content')
    op.drop_index(op.f('ix_bulk_imports_vendor_id'), table_name='bulk_imports')
    op.drop_index(op.f('ix_bulk_imports_status'), table_name='bulk_imports')
    op.drop_index(op.f('ix_bulk_imports_id'), table_name='bulk_imports')
    op.drop_table('bulk_imports')
    op.drop_index(op.f('ix_addresses_user_id'), table_name='addresses')
    op.drop_index(op.f('ix_addresses_id'), table_name='addresses')
    op.drop_table('addresses')
    op.drop_index(op.f('ix_system_setting_audits_setting_id'), table_name='system_setting_audits')
    op.drop_index(op.f('ix_system_setting_audits_key'), table_name='system_setting_audits')
    op.drop_index(op.f('ix_system_setting_audits_id'), table_name='system_setting_audits')
    op.drop_index(op.f('ix_system_setting_audits_changed_by'), table_name='system_setting_audits')
    op.drop_table('system_setting_audits')
    op.drop_index(op.f('ix_security_alerts_id'), table_name='security_alerts')
    op.drop_index(op.f('ix_security_alerts_alert_type'), table_name='security_alerts')
    op.drop_table('security_alerts')
    # ### end Alembic commands ###
