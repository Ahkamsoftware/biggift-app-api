"""add_returns_module

Revision ID: f86398363cf4
Revises: 2026_01_25_create_export_tables
Create Date: 2026-01-25 18:40:37.242785

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "f86398363cf4"
down_revision: Union[str, Sequence[str], None] = "2026_01_25_create_export_tables"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    
    # Create OTP table
    op.execute("""
        CREATE TABLE IF NOT EXISTS otps (
            id SERIAL PRIMARY KEY,
            user_id INTEGER NOT NULL REFERENCES users(id),
            otp_code VARCHAR(6) NOT NULL,
            expires_at TIMESTAMP NOT NULL,
            is_used BOOLEAN NOT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS ix_otps_id ON otps(id)")
    op.execute("CREATE INDEX IF NOT EXISTS ix_otps_user_id ON otps(user_id)")
    
    # Drop tables safely
    for table in [
        "themes", "cms_content_versions", "metrics_monthly", "export_jobs",
        "cms_leads", "cms_enquiries", "cms_content_visibility", "metrics_weekly",
        "cms_media", "metrics_daily", "subcategories", "cms_content_media",
        "export_audit_log", "theme_products", "kits", "_alembic_tmp_vendors",
        "categories", "kit_items", "theme_state_history", "cms_content"
    ]:
        op.execute(f"DROP TABLE IF EXISTS {table} CASCADE")
    
    # Create enum types if they don't exist
    op.execute("""
        DO $$ BEGIN
            CREATE TYPE eventstatus AS ENUM ('PENDING', 'PROCESSING', 'PROCESSED', 'FAILED', 'RETRY_PENDING', 'DEAD_LETTER');
        EXCEPTION
            WHEN duplicate_object THEN null;
        END $$;
    """)
    
    op.execute("""
        DO $$ BEGIN
            CREATE TYPE transactiontype AS ENUM ('CREDIT', 'DEBIT');
        EXCEPTION
            WHEN duplicate_object THEN null;
        END $$;
    """)
    
    op.execute("""
        DO $$ BEGIN
            CREATE TYPE transactionreason AS ENUM (
                'VOUCHER_PURCHASE', 'ALLOCATION_TO_EMPLOYEE', 'VOUCHER_EXPIRED_REVERSAL',
                'ALLOCATION_FROM_VENDOR', 'ORDER_PAYMENT', 'ORDER_REFUND', 'VOUCHER_EXPIRED',
                'PLATFORM_FEE', 'RECONCILIATION_ADJUSTMENT', 'REFUND_PROCESSING',
                'MANUAL_ADJUSTMENT', 'FRAUD_REVERSAL'
            );
        EXCEPTION
            WHEN duplicate_object THEN null;
        END $$;
    """)
    
    op.execute("""
        DO $$ BEGIN
            CREATE TYPE notificationchannel AS ENUM ('EMAIL', 'IN_APP', 'WEBHOOK');
        EXCEPTION
            WHEN duplicate_object THEN null;
        END $$;
    """)
    
    op.execute("""
        DO $$ BEGIN
            CREATE TYPE notificationstatus AS ENUM ('PENDING', 'SENT', 'FAILED', 'READ');
        EXCEPTION
            WHEN duplicate_object THEN null;
        END $$;
    """)
    
    op.execute("""
        DO $$ BEGIN
            CREATE TYPE notificationpriority AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');
        EXCEPTION
            WHEN duplicate_object THEN null;
        END $$;
    """)
    
    op.execute("""
        DO $$ BEGIN
            CREATE TYPE securityeventtype AS ENUM (
                'TENANT_VIOLATION', 'TENANT_MISMATCH', 'TENANT_CONTEXT_MISSING',
                'VENDOR_SUSPENDED_ACCESS', 'UNAUTHORIZED_ACCESS', 'PERMISSION_DENIED'
            );
        EXCEPTION
            WHEN duplicate_object THEN null;
        END $$;
    """)
    
    op.execute("""
        DO $$ BEGIN
            CREATE TYPE usertype AS ENUM ('SUPER_ADMIN', 'ADMIN', 'VENDOR_ADMIN', 'VENDOR_EMPLOYEE', 'NORMAL_USER');
        EXCEPTION
            WHEN duplicate_object THEN null;
        END $$;
    """)
    
    op.execute("""
        DO $$ BEGIN
            CREATE TYPE wallettype AS ENUM ('VENDOR', 'EMPLOYEE', 'SYSTEM');
        EXCEPTION
            WHEN duplicate_object THEN null;
        END $$;
    """)
    
    op.execute("""
        DO $$ BEGIN
            CREATE TYPE walletstatus AS ENUM ('ACTIVE', 'FROZEN', 'CLOSED');
        EXCEPTION
            WHEN duplicate_object THEN null;
        END $$;
    """)
    
    # Drop indexes before altering ENUM columns
    op.execute("DROP INDEX IF EXISTS ix_events_status")
    op.execute("DROP INDEX IF EXISTS ix_ledger_entries_type")
    op.execute("DROP INDEX IF EXISTS ix_ledger_entries_reason")
    op.execute("DROP INDEX IF EXISTS ix_notification_logs_status")
    
    # Alter events table
    op.execute("""
        DO $$ BEGIN
            IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='events' AND column_name='status') THEN
                ALTER TABLE events ALTER COLUMN status DROP DEFAULT;
                ALTER TABLE events ALTER COLUMN status TYPE eventstatus USING status::text::eventstatus;
                ALTER TABLE events ALTER COLUMN status SET DEFAULT 'PENDING'::eventstatus;
            END IF;
        END $$;
    """)
    
    # Alter ledger_entries table
    op.execute("""
        DO $$ BEGIN
            IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='ledger_entries' AND column_name='type') THEN
                ALTER TABLE ledger_entries ALTER COLUMN type TYPE transactiontype USING type::text::transactiontype;
            END IF;
        END $$;
    """)
    
    op.execute("""
        DO $$ BEGIN
            IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='ledger_entries' AND column_name='reason') THEN
                ALTER TABLE ledger_entries ALTER COLUMN reason TYPE transactionreason USING reason::text::transactionreason;
            END IF;
        END $$;
    """)
    
    # Alter notification_logs table
    op.execute("""
        DO $$ BEGIN
            IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='notification_logs' AND column_name='channel') THEN
                ALTER TABLE notification_logs ALTER COLUMN channel TYPE notificationchannel USING channel::text::notificationchannel;
            END IF;
        END $$;
    """)
    
    op.execute("""
        DO $$ BEGIN
            IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='notification_logs' AND column_name='status') THEN
                ALTER TABLE notification_logs ALTER COLUMN status DROP DEFAULT;
                ALTER TABLE notification_logs ALTER COLUMN status TYPE notificationstatus USING status::text::notificationstatus;
                ALTER TABLE notification_logs ALTER COLUMN status SET DEFAULT 'PENDING'::notificationstatus;
            END IF;
        END $$;
    """)
    
    op.execute("""
        DO $$ BEGIN
            IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='notification_logs' AND column_name='priority') THEN
                ALTER TABLE notification_logs ALTER COLUMN priority DROP DEFAULT;
                ALTER TABLE notification_logs ALTER COLUMN priority TYPE notificationpriority USING priority::text::notificationpriority;
                ALTER TABLE notification_logs ALTER COLUMN priority SET DEFAULT 'MEDIUM'::notificationpriority;
            END IF;
        END $$;
    """)
    
    # Alter roles table
    op.execute("""
        DO $$ BEGIN
            IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='roles' AND column_name='updated_at') THEN
                ALTER TABLE roles ALTER COLUMN updated_at SET NOT NULL;
            END IF;
        END $$;
    """)
    
    # Alter security_audit_logs table
    op.execute("""
        DO $$ BEGIN
            IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='security_audit_logs' AND column_name='event_type') THEN
                ALTER TABLE security_audit_logs ALTER COLUMN event_type TYPE securityeventtype USING event_type::text::securityeventtype;
            END IF;
        END $$;
    """)
    
    op.execute("CREATE INDEX IF NOT EXISTS ix_security_audit_user_timestamp ON security_audit_logs(user_id, timestamp)")
    op.execute("CREATE INDEX IF NOT EXISTS ix_security_audit_vendor_timestamp ON security_audit_logs(user_vendor_id, timestamp)")
    op.execute("CREATE INDEX IF NOT EXISTS ix_security_audit_violation ON security_audit_logs(event_type, user_vendor_id, resource_vendor_id)")
    
    # Alter user_profiles table
    op.execute("DROP INDEX IF EXISTS ix_user_profiles_user_id")
    op.execute("CREATE UNIQUE INDEX IF NOT EXISTS ix_user_profiles_user_id ON user_profiles(user_id)")
    
    # Alter users table
    op.execute("""
        DO $$ BEGIN
            IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='users' AND column_name='failed_login_attempts') THEN
                ALTER TABLE users ADD COLUMN failed_login_attempts INTEGER NOT NULL DEFAULT 0;
            END IF;
        END $$;
    """)
    
    op.execute("""
        DO $$ BEGIN
            IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='users' AND column_name='locked_until') THEN
                ALTER TABLE users ADD COLUMN locked_until TIMESTAMP;
            END IF;
        END $$;
    """)
    
    op.execute("""
        DO $$ BEGIN
            IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='users' AND column_name='user_type') THEN
                ALTER TABLE users ALTER COLUMN user_type TYPE usertype USING user_type::text::usertype;
            END IF;
        END $$;
    """)
    
    # Drop vendor indexes safely
    op.execute("DROP INDEX IF EXISTS ix_vendor_profiles_user_id")
    op.execute("DROP INDEX IF EXISTS ix_vendor_profiles_id")
    op.execute("DROP INDEX IF EXISTS ix_vendor_profiles_business_registration_number")
    op.execute("DROP INDEX IF EXISTS ix_vendor_profiles_company_name")
    
    # Alter vendors table
    op.execute("""
        DO $$ BEGIN
            IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='vendors' AND column_name='slug') THEN
                ALTER TABLE vendors ALTER COLUMN slug SET NOT NULL;
            END IF;
        END $$;
    """)
    
    op.execute("""
        DO $$ BEGIN
            IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='vendors' AND column_name='business_registration_number') THEN
                ALTER TABLE vendors ALTER COLUMN business_registration_number DROP NOT NULL;
            END IF;
        END $$;
    """)
    
    op.execute("""
        DO $$ BEGIN
            IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='vendors' AND column_name='tax_id') THEN
                ALTER TABLE vendors ALTER COLUMN tax_id DROP NOT NULL;
            END IF;
        END $$;
    """)
    
    op.execute("ALTER TABLE vendors DROP COLUMN IF EXISTS vendor_tier")
    op.execute("ALTER TABLE vendors DROP COLUMN IF EXISTS bank_details")
    op.execute("ALTER TABLE vendors DROP COLUMN IF EXISTS payment_terms")
    op.execute("ALTER TABLE vendors DROP COLUMN IF EXISTS user_id")
    op.execute("ALTER TABLE vendors DROP COLUMN IF EXISTS verified_at")
    op.execute("ALTER TABLE vendors DROP COLUMN IF EXISTS is_verified")
    
    # Drop wallet constraints and indexes before altering ENUM columns
    op.execute("ALTER TABLE wallets DROP CONSTRAINT IF EXISTS ck_employee_id_consistency")
    op.execute("DROP INDEX IF EXISTS ix_wallets_wallet_type")
    op.execute("DROP INDEX IF EXISTS ix_wallets_status")
    op.execute("DROP INDEX IF EXISTS ix_wallets_vendor_status")
    op.execute("DROP INDEX IF EXISTS ix_wallets_vendor_type")
    op.execute("DROP INDEX IF EXISTS uq_vendor_wallet")
    op.execute("DROP INDEX IF EXISTS uq_employee_wallet")
    
    # Alter wallets table
    op.execute("""
        DO $$ BEGIN
            IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='wallets' AND column_name='wallet_type') THEN
                ALTER TABLE wallets ALTER COLUMN wallet_type TYPE wallettype USING wallet_type::text::wallettype;
            END IF;
        END $$;
    """)
    
    op.execute("""
        DO $$ BEGIN
            IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='wallets' AND column_name='status') THEN
                ALTER TABLE wallets ALTER COLUMN status DROP DEFAULT;
                ALTER TABLE wallets ALTER COLUMN status TYPE walletstatus USING status::text::walletstatus;
                ALTER TABLE wallets ALTER COLUMN status SET DEFAULT 'ACTIVE'::walletstatus;
            END IF;
        END $$;
    """)


def downgrade() -> None:
    """Downgrade schema."""
    pass
