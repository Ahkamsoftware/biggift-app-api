"""Fix audit_logs missing action column

Revision ID: fix_audit_logs_action_column
Revises: merge_brand_store_into_vendor
Create Date: 2026-02-20 12:30:00.000000

"""
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = 'fix_audit_logs_action_column'
down_revision = 'merge_brand_store_into_vendor'
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Migrate audit_logs from old schema (event/timestamp) to new schema (action/entity_type/created_at)."""
    
    # Create AuditAction enum if it doesn't exist
    op.execute("""
        DO $$ BEGIN
            CREATE TYPE auditaction AS ENUM (
                'CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'EXPORT', 'IMPORT', 
                'APPROVE', 'REJECT', 'AUTHORIZATION_SUCCESS', 'AUTHORIZATION_FAILURE'
            );
        EXCEPTION
            WHEN duplicate_object THEN null;
        END $$;
    """)
    
    # Create AuditEntity enum if it doesn't exist
    op.execute("""
        DO $$ BEGIN
            CREATE TYPE auditentity AS ENUM (
                'PRODUCT', 'ORDER', 'USER', 'VENDOR', 'BANNER', 'CONFIGURATION', 'SYSTEM', 'RBAC'
            );
        EXCEPTION
            WHEN duplicate_object THEN null;
        END $$;
    """)
    
    # Add new columns
    op.execute("""
        ALTER TABLE audit_logs 
        ADD COLUMN IF NOT EXISTS action auditaction,
        ADD COLUMN IF NOT EXISTS entity_type auditentity,
        ADD COLUMN IF NOT EXISTS entity_id VARCHAR(255),
        ADD COLUMN IF NOT EXISTS changes JSONB,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT NOW()
    """)
    
    # Migrate data: map "event" to "action" and "timestamp" to "created_at"
    op.execute("""
        UPDATE audit_logs 
        SET 
            action = CASE 
                WHEN event ILIKE '%create%' THEN 'CREATE'::auditaction
                WHEN event ILIKE '%update%' THEN 'UPDATE'::auditaction
                WHEN event ILIKE '%delete%' THEN 'DELETE'::auditaction
                WHEN event ILIKE '%login%' THEN 'LOGIN'::auditaction
                WHEN event ILIKE '%approve%' THEN 'APPROVE'::auditaction
                WHEN event ILIKE '%reject%' THEN 'REJECT'::auditaction
                ELSE 'UPDATE'::auditaction
            END,
            entity_type = CASE 
                WHEN event ILIKE '%product%' THEN 'PRODUCT'::auditentity
                WHEN event ILIKE '%order%' THEN 'ORDER'::auditentity
                WHEN event ILIKE '%user%' THEN 'USER'::auditentity
                WHEN event ILIKE '%vendor%' THEN 'VENDOR'::auditentity
                WHEN event ILIKE '%banner%' THEN 'BANNER'::auditentity
                ELSE 'SYSTEM'::auditentity
            END,
            created_at = COALESCE(created_at, timestamp)
        WHERE action IS NULL OR entity_type IS NULL
    """)
    
    # Make new columns NOT NULL after migration
    op.execute("""
        ALTER TABLE audit_logs 
        ALTER COLUMN action SET NOT NULL,
        ALTER COLUMN entity_type SET NOT NULL,
        ALTER COLUMN created_at SET NOT NULL
    """)
    
    # Drop old indexes
    op.execute("DROP INDEX IF EXISTS ix_audit_logs_event")
    op.execute("DROP INDEX IF EXISTS ix_audit_logs_event_timestamp")
    op.execute("DROP INDEX IF EXISTS ix_audit_logs_timestamp")
    
    # Create new indexes
    op.create_index(op.f('ix_audit_logs_action'), 'audit_logs', ['action'], unique=False)
    op.create_index('ix_audit_logs_action_created', 'audit_logs', ['action', 'created_at'], unique=False)
    op.create_index(op.f('ix_audit_logs_entity_type'), 'audit_logs', ['entity_type'], unique=False)
    op.create_index('ix_audit_logs_entity_created', 'audit_logs', ['entity_type', 'entity_id', 'created_at'], unique=False)
    op.create_index(op.f('ix_audit_logs_created_at'), 'audit_logs', ['created_at'], unique=False)
    
    # Drop old columns (optional - comment out if you want to keep them for reference)
    # op.drop_column('audit_logs', 'event')
    # op.drop_column('audit_logs', 'timestamp')


def downgrade() -> None:
    """Revert audit_logs schema changes."""
    op.drop_index('ix_audit_logs_entity_created', table_name='audit_logs')
    op.drop_index(op.f('ix_audit_logs_created_at'), table_name='audit_logs')
    op.drop_index(op.f('ix_audit_logs_entity_type'), table_name='audit_logs')
    op.drop_index('ix_audit_logs_action_created', table_name='audit_logs')
    op.drop_index(op.f('ix_audit_logs_action'), table_name='audit_logs')
    
    op.drop_column('audit_logs', 'created_at')
    op.drop_column('audit_logs', 'changes')
    op.drop_column('audit_logs', 'entity_id')
    op.drop_column('audit_logs', 'entity_type')
    op.drop_column('audit_logs', 'action')
