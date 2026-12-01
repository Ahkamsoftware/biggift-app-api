"""add_notifications_v1

Revision ID: 58c8ac1402f5
Revises: 6e5c76f7b613
Create Date: 2026-01-25 09:52:29.152997

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "58c8ac1402f5"
down_revision: Union[str, Sequence[str], None] = "2026_01_25_customizations"  # Depends on customizations
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""

    # 1. New Tables
    op.create_table(
        "events",
        sa.Column("id", sa.String(length=26), nullable=False),
        sa.Column("event_type", sa.String(length=100), nullable=False),
        sa.Column("source_module", sa.String(length=50), nullable=False),
        sa.Column("vendor_id", sa.Integer(), nullable=True),
        sa.Column("actor_id", sa.Integer(), nullable=True),
        sa.Column("actor_type", sa.String(length=20), nullable=False),
        sa.Column("payload", sa.JSON(), nullable=False),
        sa.Column(
            "status", sa.String(length=20), nullable=False, server_default="PENDING"
        ),
        sa.Column(
            "processing_attempts", sa.Integer(), nullable=False, server_default="0"
        ),
        sa.Column("last_error", sa.Text(), nullable=True),
        sa.Column("next_retry_at", sa.DateTime(), nullable=True),
        sa.Column(
            "occurred_at",
            sa.DateTime(),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.Column("processed_at", sa.DateTime(), nullable=True),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        op.f("ix_events_event_type"), "events", ["event_type"], unique=False
    )
    op.create_index(op.f("ix_events_id"), "events", ["id"], unique=False)
    op.create_index(
        op.f("ix_events_next_retry_at"), "events", ["next_retry_at"], unique=False
    )
    op.create_index(op.f("ix_events_status"), "events", ["status"], unique=False)
    op.create_index(op.f("ix_events_vendor_id"), "events", ["vendor_id"], unique=False)

    op.create_table(
        "security_audit_logs",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("event_type", sa.String(length=50), nullable=False),
        sa.Column("severity", sa.String(length=20), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=True),
        sa.Column("user_email", sa.String(), nullable=True),
        sa.Column("user_type", sa.String(length=50), nullable=True),
        sa.Column("user_vendor_id", sa.Integer(), nullable=True),
        sa.Column("resource_vendor_id", sa.Integer(), nullable=True),
        sa.Column("resource_type", sa.String(length=50), nullable=True),
        sa.Column("resource_id", sa.String(length=100), nullable=True),
        sa.Column("endpoint", sa.String(length=255), nullable=True),
        sa.Column("http_method", sa.String(length=10), nullable=True),
        sa.Column("ip_address", sa.String(length=45), nullable=True),
        sa.Column("user_agent", sa.Text(), nullable=True),
        sa.Column("request_id", sa.String(length=100), nullable=True),
        sa.Column("message", sa.Text(), nullable=True),
        sa.Column("extra_data", sa.JSON(), nullable=True),
        sa.Column(
            "timestamp",
            sa.DateTime(),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_security_audit_event_timestamp",
        "security_audit_logs",
        ["event_type", "timestamp"],
        unique=False,
    )
    op.create_index(
        op.f("ix_security_audit_logs_event_type"),
        "security_audit_logs",
        ["event_type"],
        unique=False,
    )
    op.create_index(
        op.f("ix_security_audit_logs_id"), "security_audit_logs", ["id"], unique=False
    )
    op.create_index(
        op.f("ix_security_audit_logs_request_id"),
        "security_audit_logs",
        ["request_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_security_audit_logs_resource_type"),
        "security_audit_logs",
        ["resource_type"],
        unique=False,
    )
    op.create_index(
        op.f("ix_security_audit_logs_resource_vendor_id"),
        "security_audit_logs",
        ["resource_vendor_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_security_audit_logs_severity"),
        "security_audit_logs",
        ["severity"],
        unique=False,
    )
    op.create_index(
        op.f("ix_security_audit_logs_timestamp"),
        "security_audit_logs",
        ["timestamp"],
        unique=False,
    )
    op.create_index(
        op.f("ix_security_audit_logs_user_id"),
        "security_audit_logs",
        ["user_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_security_audit_logs_user_vendor_id"),
        "security_audit_logs",
        ["user_vendor_id"],
        unique=False,
    )

    op.create_table(
        "notification_logs",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("event_id", sa.String(length=26), nullable=False),
        sa.Column("recipient_user_id", sa.Integer(), nullable=True),
        sa.Column("recipient_email", sa.String(length=255), nullable=True),
        sa.Column("channel", sa.String(length=20), nullable=False),
        sa.Column(
            "status", sa.String(length=20), nullable=False, server_default="PENDING"
        ),
        sa.Column(
            "priority", sa.String(length=20), nullable=False, server_default="MEDIUM"
        ),
        sa.Column("provider_message_id", sa.String(length=255), nullable=True),
        sa.Column("db_content_snapshot", sa.JSON(), nullable=True),
        sa.Column("error_message", sa.Text(), nullable=True),
        sa.Column("retry_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column(
            "created_at",
            sa.DateTime(),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.Column("sent_at", sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(
            ["event_id"],
            ["events.id"],
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        op.f("ix_notification_logs_event_id"),
        "notification_logs",
        ["event_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_notification_logs_id"), "notification_logs", ["id"], unique=False
    )
    op.create_index(
        op.f("ix_notification_logs_recipient_user_id"),
        "notification_logs",
        ["recipient_user_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_notification_logs_status"),
        "notification_logs",
        ["status"],
        unique=False,
    )

    # 2. Add permissions_version to users
    # NOTE: This column is already added in migration 57eee4026451 (add_refresh_tokens_and_permissions_version)
    # op.add_column(
    #     "users",
    #     sa.Column(
    #         "permissions_version", sa.Integer(), nullable=False, server_default="1"
    #     ),
    # )

    # 3. Vendors Table Updates (Safe additions only)
    op.add_column("vendors", sa.Column("slug", sa.String(length=100), nullable=True))
    op.add_column(
        "vendors",
        sa.Column(
            "status", sa.String(length=20), server_default="ACTIVE", nullable=False
        ),
    )
    op.add_column(
        "vendors",
        sa.Column(
            "subscription_tier",
            sa.String(length=20),
            server_default="BRONZE",
            nullable=False,
        ),
    )
    op.add_column("vendors", sa.Column("extra_data", sa.JSON(), nullable=True))
    op.add_column("vendors", sa.Column("created_by_id", sa.Integer(), nullable=True))
    op.add_column("vendors", sa.Column("suspended_at", sa.DateTime(), nullable=True))
    op.add_column("vendors", sa.Column("suspended_by_id", sa.Integer(), nullable=True))
    op.add_column("vendors", sa.Column("suspension_reason", sa.Text(), nullable=True))

    op.create_index("ix_vendors_id", "vendors", ["id"], unique=False)
    op.create_index("ix_vendors_slug", "vendors", ["slug"], unique=True)
    op.create_index("ix_vendors_status", "vendors", ["status"], unique=False)
    op.create_index("ix_vendors_tier", "vendors", ["subscription_tier"], unique=False)


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_table("notification_logs")
    op.drop_table("security_audit_logs")
    op.drop_table("events")
