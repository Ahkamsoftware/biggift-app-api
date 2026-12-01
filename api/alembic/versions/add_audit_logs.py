"""Add audit logs table

Revision ID: add_audit_logs
Revises: add_notification_tables
Create Date: 2026-02-10 21:40:00.000000

"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = "add_audit_logs"
down_revision = "add_notification_tables"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Skip if audit_logs table already exists (created in add_rbac_tables)
    bind = op.get_bind()
    inspector = sa.inspect(bind)
    existing_tables = inspector.get_table_names()
    
    if "audit_logs" in existing_tables:
        # Table already exists from add_rbac_tables, skip this migration
        return
    
    # Create audit_logs table
    op.create_table(
        "audit_logs",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=True),
        sa.Column(
            "action",
            sa.Enum(
                "CREATE",
                "UPDATE",
                "DELETE",
                "LOGIN",
                "EXPORT",
                "IMPORT",
                "APPROVE",
                "REJECT",
                name="auditaction",
            ),
            nullable=False,
        ),
        sa.Column(
            "entity_type",
            sa.Enum(
                "PRODUCT",
                "ORDER",
                "USER",
                "VENDOR",
                "BANNER",
                "CONFIGURATION",
                "SYSTEM",
                name="auditentity",
            ),
            nullable=False,
        ),
        sa.Column("entity_id", sa.String(length=255), nullable=True),
        sa.Column("changes", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column("ip_address", sa.String(length=50), nullable=True),
        sa.Column("user_agent", sa.String(length=255), nullable=True),
        sa.Column(
            "created_at", sa.DateTime(), server_default=sa.text("now()"), nullable=False
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["users.id"],
        ),
    )
    op.create_index(op.f("ix_audit_logs_id"), "audit_logs", ["id"], unique=False)
    op.create_index(
        op.f("ix_audit_logs_action"), "audit_logs", ["action"], unique=False
    )
    op.create_index(
        op.f("ix_audit_logs_entity_type"), "audit_logs", ["entity_type"], unique=False
    )
    op.create_index(
        op.f("ix_audit_logs_user_id"), "audit_logs", ["user_id"], unique=False
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_audit_logs_user_id"), table_name="audit_logs")
    op.drop_index(op.f("ix_audit_logs_entity_type"), table_name="audit_logs")
    op.drop_index(op.f("ix_audit_logs_action"), table_name="audit_logs")
    op.drop_index(op.f("ix_audit_logs_id"), table_name="audit_logs")
    op.drop_table("audit_logs")

    # Drop types if PostgreSQL
    bind = op.get_bind()
    if bind.engine.name == "postgresql":
        sa.Enum(name="auditaction").drop(bind, checkfirst=True)
        sa.Enum(name="auditentity").drop(bind, checkfirst=True)
