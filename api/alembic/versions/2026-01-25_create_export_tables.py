"""
Create Export Tables

Revision ID: 2026_01_25_create_export_tables
Revises: 2026_01_25_create_metrics_tables
Create Date: 2026-01-25 15:50:00

Creates tables for export job tracking and audit logging.
"""

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "2026_01_25_create_export_tables"
down_revision = "2026_01_25_create_metrics_tables"
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Create export tables"""

    # Create export_jobs table
    op.create_table(
        "export_jobs",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("domain", sa.String(length=50), nullable=False),
        sa.Column("filters", sa.JSON(), nullable=True),
        sa.Column("format", sa.String(length=10), nullable=False),
        sa.Column("status", sa.String(length=20), nullable=False),
        sa.Column("file_url", sa.String(length=500), nullable=True),
        sa.Column("row_count", sa.Integer(), nullable=True),
        sa.Column("file_size_bytes", sa.Integer(), nullable=True),
        sa.Column("error_message", sa.String(length=500), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.Column("started_at", sa.DateTime(), nullable=True),
        sa.Column("completed_at", sa.DateTime(), nullable=True),
        sa.Column("expires_at", sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )

    # Indexes for export_jobs
    op.create_index("ix_export_jobs_id", "export_jobs", ["id"])
    op.create_index("ix_export_jobs_user_id", "export_jobs", ["user_id"])
    op.create_index("ix_export_jobs_status", "export_jobs", ["status"])
    op.create_index("ix_export_jobs_created_at", "export_jobs", ["created_at"])
    op.create_index("ix_export_jobs_user_status", "export_jobs", ["user_id", "status"])

    # Create export_audit_log table
    op.create_table(
        "export_audit_log",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("export_job_id", sa.Integer(), nullable=True),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("tenant_id", sa.Integer(), nullable=True),
        sa.Column("domain", sa.String(length=50), nullable=False),
        sa.Column("filters", sa.JSON(), nullable=True),
        sa.Column("row_count", sa.Integer(), nullable=False),
        sa.Column("file_size_bytes", sa.Integer(), nullable=False),
        sa.Column(
            "exported_at",
            sa.DateTime(),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["export_job_id"], ["export_jobs.id"]),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
        sa.ForeignKeyConstraint(["tenant_id"], ["vendors.id"]),
        sa.PrimaryKeyConstraint("id"),
    )

    # Indexes for export_audit_log
    op.create_index("ix_export_audit_log_id", "export_audit_log", ["id"])
    op.create_index(
        "ix_export_audit_log_export_job_id", "export_audit_log", ["export_job_id"]
    )
    op.create_index("ix_export_audit_log_user_id", "export_audit_log", ["user_id"])
    op.create_index("ix_export_audit_log_tenant_id", "export_audit_log", ["tenant_id"])
    op.create_index("ix_export_audit_log_domain", "export_audit_log", ["domain"])
    op.create_index(
        "ix_export_audit_log_exported_at", "export_audit_log", ["exported_at"]
    )
    op.create_index(
        "ix_export_audit_user_domain", "export_audit_log", ["user_id", "domain"]
    )
    op.create_index(
        "ix_export_audit_tenant_domain", "export_audit_log", ["tenant_id", "domain"]
    )


def downgrade() -> None:
    """Drop export tables"""

    op.drop_table("export_audit_log")
    op.drop_table("export_jobs")
