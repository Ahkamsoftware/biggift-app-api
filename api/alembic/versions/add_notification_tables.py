"""Add notification logs table

Revision ID: add_notification_tables
Revises: add_user_addresses
Create Date: 2026-02-10 21:35:00.000000

"""

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "add_notification_tables"
down_revision = "add_user_addresses"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Skip if notification_logs table already exists (created in add_notifications_v1)
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    existing_tables = inspector.get_table_names()
    
    if "notification_logs" in existing_tables:
        # Table already exists from add_notifications_v1, skip this migration
        return
    
    # Create ENUM types if they don't exist (defensively)
    op.execute("""
        DO $$ BEGIN
            CREATE TYPE notificationtype AS ENUM ('EMAIL', 'SMS', 'PUSH');
        EXCEPTION
            WHEN duplicate_object THEN null;
        END $$;
    """)
    
    op.execute("""
        DO $$ BEGIN
            CREATE TYPE notificationstatus AS ENUM ('PENDING', 'QUEUED', 'SENT', 'FAILED');
        EXCEPTION
            WHEN duplicate_object THEN null;
        END $$;
    """)
    
    # Create notification_logs table
    op.create_table(
        "notification_logs",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=True),
        sa.Column(
            "type",
            sa.Enum("EMAIL", "SMS", "PUSH", name="notificationtype", create_type=False),
            nullable=False,
        ),
        sa.Column(
            "status",
            sa.Enum("PENDING", "QUEUED", "SENT", "FAILED", name="notificationstatus", create_type=False),
            nullable=True,
        ),
        sa.Column("recipient", sa.String(length=255), nullable=False),
        sa.Column("subject", sa.String(length=255), nullable=True),
        sa.Column("content", sa.Text(), nullable=True),
        sa.Column("error_message", sa.Text(), nullable=True),
        sa.Column(
            "created_at", sa.DateTime(), server_default=sa.text("now()"), nullable=False
        ),
        sa.Column("sent_at", sa.DateTime(), nullable=True),
        sa.PrimaryKeyConstraint("id"),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["users.id"],
        ),
    )
    op.create_index(
        op.f("ix_notification_logs_id"), "notification_logs", ["id"], unique=False
    )
    op.create_index(
        op.f("ix_notification_logs_status"),
        "notification_logs",
        ["status"],
        unique=False,
    )
    op.create_index(
        op.f("ix_notification_logs_user_id"),
        "notification_logs",
        ["user_id"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_notification_logs_user_id"), table_name="notification_logs")
    op.drop_index(op.f("ix_notification_logs_status"), table_name="notification_logs")
    op.drop_index(op.f("ix_notification_logs_id"), table_name="notification_logs")
    op.drop_table("notification_logs")

    # Drop types if PostgreSQL
    bind = op.get_bind()
    if bind.engine.name == "postgresql":
        sa.Enum(name="notificationtype").drop(bind, checkfirst=True)
        sa.Enum(name="notificationstatus").drop(bind, checkfirst=True)
