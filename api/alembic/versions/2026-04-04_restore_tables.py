"""restore dropped tables

Revision ID: restore_tables_001
Revises: 5f56be0a0214
Create Date: 2026-04-04 14:15:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = 'restore_tables_001'
down_revision: Union[str, Sequence[str], None] = '5f56be0a0214'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    conn = op.get_bind()
    inspector = sa.inspect(conn)
    tables = inspector.get_table_names()

    # 1. Restore email_logs
    if 'email_logs' not in tables:
        op.create_table(
            'email_logs',
            sa.Column('id', sa.Integer(), nullable=False),
            sa.Column('email_id', sa.String(length=100), nullable=False),
            sa.Column('batch_id', sa.String(length=100), nullable=True),
            sa.Column('recipient_email', sa.String(length=255), nullable=False),
            sa.Column('recipient_user_id', sa.Integer(), nullable=True),
            sa.Column('subject', sa.String(length=998), nullable=False),
            sa.Column('email_type', sa.String(length=50), nullable=False),
            sa.Column('status', sa.String(length=20), nullable=False),
            sa.Column('is_test_mode', sa.Boolean(), nullable=False, server_default='false'),
            sa.Column('original_recipient_email', sa.String(length=255), nullable=True),
            sa.Column('test_recipient_email', sa.String(length=255), nullable=True),
            sa.Column('provider_response', postgresql.JSON(astext_type=sa.Text()), nullable=True),
            sa.Column('error_message', sa.Text(), nullable=True),
            sa.Column('retry_count', sa.Integer(), nullable=False, server_default='0'),
            sa.Column('email_metadata', postgresql.JSON(astext_type=sa.Text()), nullable=True),
            sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
            sa.Column('sent_at', sa.DateTime(timezone=True), nullable=True),
            sa.ForeignKeyConstraint(['recipient_user_id'], ['users.id'], ondelete='SET NULL'),
            sa.PrimaryKeyConstraint('id')
        )
        op.create_index('ix_email_logs_id', 'email_logs', ['id'], unique=False)
        op.create_index('ix_email_logs_email_id', 'email_logs', ['email_id'], unique=False)
        op.create_index('ix_email_logs_status', 'email_logs', ['status'], unique=False)
        op.create_index('ix_email_logs_created_at', 'email_logs', ['created_at'], unique=False)

    # 2. Restore email_delivery_metrics
    if 'email_delivery_metrics' not in tables:
        op.create_table(
            'email_delivery_metrics',
            sa.Column('id', sa.Integer(), nullable=False),
            sa.Column('period_start', sa.DateTime(timezone=True), nullable=False),
            sa.Column('period_end', sa.DateTime(timezone=True), nullable=False),
            sa.Column('granularity', sa.String(length=20), nullable=False),
            sa.Column('email_type', sa.String(length=50), nullable=False),
            sa.Column('total_sent', sa.Integer(), nullable=False, server_default='0'),
            sa.Column('total_failed', sa.Integer(), nullable=False, server_default='0'),
            sa.Column('total_queued', sa.Integer(), nullable=False, server_default='0'),
            sa.Column('avg_delivery_time_ms', sa.Integer(), nullable=True),
            sa.Column('test_mode_count', sa.Integer(), nullable=False, server_default='0'),
            sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
            sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
            sa.PrimaryKeyConstraint('id')
        )

    # 3. Restore addresses (model Address table is "addresses")
    if 'addresses' not in tables:
        op.create_table(
            'addresses',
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
            sa.Column('country', sa.String(length=100), server_default='India', nullable=False),
            sa.Column('is_default', sa.Boolean(), nullable=False, server_default='false'),
            sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
            sa.Column('updated_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
            sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='CASCADE'),
            sa.PrimaryKeyConstraint('id')
        )
        op.create_index('ix_addresses_id', 'addresses', ['id'], unique=False)
        op.create_index('ix_addresses_user_id', 'addresses', ['user_id'], unique=False)

    # 4. Restore enquiries and enquiry_replies
    if 'enquiries' not in tables:
        op.create_table(
            'enquiries',
            sa.Column('id', sa.Integer(), nullable=False),
            sa.Column('vendor_id', sa.Integer(), nullable=False),
            sa.Column('full_name', sa.String(length=255), nullable=False),
            sa.Column('email', sa.String(length=255), nullable=False),
            sa.Column('phone_number', sa.String(length=20), nullable=False),
            sa.Column('company_name', sa.String(length=255), nullable=True),
            sa.Column('subject', sa.String(length=255), nullable=False),
            sa.Column('message', sa.Text(), nullable=False),
            sa.Column('status', sa.String(length=50), nullable=False),
            sa.Column('priority', sa.String(length=50), nullable=False),
            sa.Column('assigned_to', sa.Integer(), nullable=True),
            sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
            sa.Column('updated_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
            sa.ForeignKeyConstraint(['assigned_to'], ['users.id'], ),
            sa.ForeignKeyConstraint(['vendor_id'], ['vendors.id'], ),
            sa.PrimaryKeyConstraint('id')
        )
    
    if 'enquiry_replies' not in tables:
        op.create_table(
            'enquiry_replies',
            sa.Column('id', sa.Integer(), nullable=False),
            sa.Column('enquiry_id', sa.Integer(), nullable=False),
            sa.Column('admin_id', sa.Integer(), nullable=False),
            sa.Column('subject', sa.String(length=255), nullable=False),
            sa.Column('message', sa.Text(), nullable=False),
            sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
            sa.ForeignKeyConstraint(['admin_id'], ['users.id'], ),
            sa.ForeignKeyConstraint(['enquiry_id'], ['enquiries.id'], ondelete='CASCADE'),
            sa.PrimaryKeyConstraint('id')
        )

    # 5. Restore metrics tables
    if 'metrics_daily' not in tables:
        op.create_table(
            'metrics_daily',
            sa.Column('id', sa.Integer(), nullable=False),
            sa.Column('metric_date', sa.Date(), nullable=False),
            sa.Column('metric_type', sa.String(length=50), nullable=False),
            sa.Column('tenant_id', sa.Integer(), nullable=True),
            sa.Column('metric_data', sa.JSON(), nullable=False),
            sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
            sa.Column('updated_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
            sa.ForeignKeyConstraint(['tenant_id'], ['vendors.id'], ondelete='CASCADE'),
            sa.PrimaryKeyConstraint('id')
        )
    
    if 'metrics_weekly' not in tables:
        op.create_table(
            'metrics_weekly',
            sa.Column('id', sa.Integer(), nullable=False),
            sa.Column('week_start_date', sa.Date(), nullable=False),
            sa.Column('metric_type', sa.String(length=50), nullable=False),
            sa.Column('tenant_id', sa.Integer(), nullable=True),
            sa.Column('metric_data', sa.JSON(), nullable=False),
            sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
            sa.Column('updated_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
            sa.ForeignKeyConstraint(['tenant_id'], ['vendors.id'], ondelete='CASCADE'),
            sa.PrimaryKeyConstraint('id')
        )
    
    if 'metrics_monthly' not in tables:
        op.create_table(
            'metrics_monthly',
            sa.Column('id', sa.Integer(), nullable=False),
            sa.Column('year', sa.Integer(), nullable=False),
            sa.Column('month', sa.Integer(), nullable=False),
            sa.Column('metric_type', sa.String(length=50), nullable=False),
            sa.Column('tenant_id', sa.Integer(), nullable=True),
            sa.Column('metric_data', sa.JSON(), nullable=False),
            sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
            sa.Column('updated_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
            sa.ForeignKeyConstraint(['tenant_id'], ['vendors.id'], ondelete='CASCADE'),
            sa.PrimaryKeyConstraint('id')
        )
    
    if 'performance_events' not in tables:
        op.create_table(
            'performance_events',
            sa.Column('id', sa.Integer(), nullable=False),
            sa.Column('event_type', sa.String(length=50), nullable=False),
            sa.Column('user_id', sa.Integer(), nullable=True),
            sa.Column('vendor_id', sa.Integer(), nullable=True),
            sa.Column('product_id', sa.Integer(), nullable=True),
            sa.Column('event_metadata', sa.JSON(), nullable=True),
            sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
            sa.ForeignKeyConstraint(['product_id'], ['products.id'], ondelete='CASCADE'),
            sa.ForeignKeyConstraint(['user_id'], ['users.id'], ondelete='SET NULL'),
            sa.ForeignKeyConstraint(['vendor_id'], ['vendors.id'], ondelete='CASCADE'),
            sa.PrimaryKeyConstraint('id')
        )

    # 6. Restore export tables
    if 'export_jobs' not in tables:
        op.create_table(
            'export_jobs',
            sa.Column('id', sa.Integer(), nullable=False),
            sa.Column('user_id', sa.Integer(), nullable=False),
            sa.Column('domain', sa.String(length=50), nullable=False),
            sa.Column('filters', sa.JSON(), nullable=True),
            sa.Column('format', sa.String(length=10), nullable=False, server_default='csv'),
            sa.Column('status', sa.String(length=50), nullable=False),
            sa.Column('file_url', sa.String(length=500), nullable=True),
            sa.Column('row_count', sa.Integer(), nullable=True),
            sa.Column('file_size_bytes', sa.Integer(), nullable=True),
            sa.Column('error_message', sa.String(length=500), nullable=True),
            sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
            sa.Column('started_at', sa.DateTime(), nullable=True),
            sa.Column('completed_at', sa.DateTime(), nullable=True),
            sa.Column('expires_at', sa.DateTime(), nullable=True),
            sa.ForeignKeyConstraint(['user_id'], ['users.id'], ),
            sa.PrimaryKeyConstraint('id')
        )
    
    if 'export_audit_log' not in tables:
        op.create_table(
            'export_audit_log',
            sa.Column('id', sa.Integer(), nullable=False),
            sa.Column('export_job_id', sa.Integer(), nullable=True),
            sa.Column('user_id', sa.Integer(), nullable=False),
            sa.Column('tenant_id', sa.Integer(), nullable=True),
            sa.Column('domain', sa.String(length=50), nullable=False),
            sa.Column('filters', sa.JSON(), nullable=True),
            sa.Column('row_count', sa.Integer(), nullable=False),
            sa.Column('file_size_bytes', sa.Integer(), nullable=False),
            sa.Column('exported_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
            sa.ForeignKeyConstraint(['export_job_id'], ['export_jobs.id'], ),
            sa.ForeignKeyConstraint(['tenant_id'], ['vendors.id'], ),
            sa.ForeignKeyConstraint(['user_id'], ['users.id'], ),
            sa.PrimaryKeyConstraint('id')
        )

    # 7. Restore product options
    if 'product_options' not in tables:
        op.create_table(
            'product_options',
            sa.Column('id', sa.Integer(), nullable=False),
            sa.Column('name', sa.String(length=100), nullable=False),
            sa.Column('display_order', sa.Integer(), nullable=False),
            sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
            sa.Column('updated_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
            sa.PrimaryKeyConstraint('id'),
            sa.UniqueConstraint('name')
        )
        op.create_index('ix_product_options_id', 'product_options', ['id'], unique=False)
        op.create_index('ix_product_options_name', 'product_options', ['name'], unique=True)

    if 'product_option_values' not in tables:
        op.create_table(
            'product_option_values',
            sa.Column('id', sa.Integer(), nullable=False),
            sa.Column('option_id', sa.Integer(), nullable=False),
            sa.Column('value', sa.String(length=100), nullable=False),
            sa.Column('display_order', sa.Integer(), nullable=False),
            sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
            sa.ForeignKeyConstraint(['option_id'], ['product_options.id'], ),
            sa.PrimaryKeyConstraint('id'),
            sa.UniqueConstraint('option_id', 'value', name='uq_option_value')
        )

    if 'subcategory_options' not in tables:
        op.create_table(
            'subcategory_options',
            sa.Column('id', sa.Integer(), nullable=False),
            sa.Column('subcategory_id', sa.Integer(), nullable=False),
            sa.Column('option_id', sa.Integer(), nullable=False),
            sa.Column('is_required', sa.Boolean(), nullable=False),
            sa.Column('display_order', sa.Integer(), nullable=False),
            sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
            sa.ForeignKeyConstraint(['option_id'], ['product_options.id'], ),
            sa.ForeignKeyConstraint(['subcategory_id'], ['subcategories.id'], ),
            sa.PrimaryKeyConstraint('id'),
            sa.UniqueConstraint('subcategory_id', 'option_id', name='uq_subcategory_option')
        )

    # 8. Restore system_tasks
    if 'system_tasks' not in tables:
        op.create_table(
            'system_tasks',
            sa.Column('id', sa.Integer(), nullable=False),
            sa.Column('task_id', sa.String(length=255), nullable=False),
            sa.Column('task_type', sa.String(length=50), nullable=False),
            sa.Column('status', sa.String(length=50), nullable=False),
            sa.Column('user_id', sa.Integer(), nullable=True),
            sa.Column('result_url', sa.String(length=500), nullable=True),
            sa.Column('error_message', sa.Text(), nullable=True),
            sa.Column('metadata_json', sa.JSON(), nullable=True),
            sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
            sa.Column('updated_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
            sa.PrimaryKeyConstraint('id'),
            sa.UniqueConstraint('task_id')
        )
        op.create_index('ix_system_tasks_id', 'system_tasks', ['id'], unique=False)
        op.create_index('ix_system_tasks_task_id', 'system_tasks', ['task_id'], unique=True)


def downgrade() -> None:
    conn = op.get_bind()
    inspector = sa.inspect(conn)
    tables = inspector.get_table_names()

    if 'system_tasks' in tables: op.drop_table('system_tasks')
    if 'subcategory_options' in tables: op.drop_table('subcategory_options')
    if 'product_option_values' in tables: op.drop_table('product_option_values')
    if 'product_options' in tables: op.drop_table('product_options')
    if 'export_audit_log' in tables: op.drop_table('export_audit_log')
    if 'export_jobs' in tables: op.drop_table('export_jobs')
    if 'performance_events' in tables: op.drop_table('performance_events')
    if 'metrics_monthly' in tables: op.drop_table('metrics_monthly')
    if 'metrics_weekly' in tables: op.drop_table('metrics_weekly')
    if 'metrics_daily' in tables: op.drop_table('metrics_daily')
    if 'enquiry_replies' in tables: op.drop_table('enquiry_replies')
    if 'enquiries' in tables: op.drop_table('enquiries')
    if 'addresses' in tables: op.drop_table('addresses')
    if 'email_delivery_metrics' in tables: op.drop_table('email_delivery_metrics')
    if 'email_logs' in tables: op.drop_table('email_logs')
