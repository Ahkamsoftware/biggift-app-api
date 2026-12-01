"""
Create Metrics Tables

Revision ID: 2026_01_25_create_metrics_tables
Revises: 2026_01_25_create_search_indexes
Create Date: 2026-01-25 15:45:00

Creates tables for pre-aggregated metrics (daily, weekly, monthly).
"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import sqlite


# revision identifiers, used by Alembic.
revision = "2026_01_25_create_metrics_tables"
down_revision = "2026_01_25_create_search_indexes"
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Create metrics tables"""

    # Create metrics_daily table
    op.create_table(
        "metrics_daily",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("metric_date", sa.Date(), nullable=False),
        sa.Column("metric_type", sa.String(length=50), nullable=False),
        sa.Column("tenant_id", sa.Integer(), nullable=True),
        sa.Column("metric_data", sa.JSON(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["tenant_id"], ["vendors.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )

    # Indexes for metrics_daily
    op.create_index("ix_metrics_daily_id", "metrics_daily", ["id"])
    op.create_index("ix_metrics_daily_metric_date", "metrics_daily", ["metric_date"])
    op.create_index("ix_metrics_daily_metric_type", "metrics_daily", ["metric_type"])
    op.create_index("ix_metrics_daily_tenant_id", "metrics_daily", ["tenant_id"])
    op.create_index(
        "ix_metrics_daily_tenant_type", "metrics_daily", ["tenant_id", "metric_type"]
    )
    op.create_index(
        "ix_metrics_daily_date_type", "metrics_daily", ["metric_date", "metric_type"]
    )
    op.create_index(
        "ix_metrics_daily_unique",
        "metrics_daily",
        ["metric_date", "metric_type", "tenant_id"],
        unique=True,
    )

    # Create metrics_weekly table
    op.create_table(
        "metrics_weekly",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("week_start_date", sa.Date(), nullable=False),
        sa.Column("metric_type", sa.String(length=50), nullable=False),
        sa.Column("tenant_id", sa.Integer(), nullable=True),
        sa.Column("metric_data", sa.JSON(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["tenant_id"], ["vendors.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )

    # Indexes for metrics_weekly
    op.create_index("ix_metrics_weekly_id", "metrics_weekly", ["id"])
    op.create_index(
        "ix_metrics_weekly_week_start_date", "metrics_weekly", ["week_start_date"]
    )
    op.create_index("ix_metrics_weekly_metric_type", "metrics_weekly", ["metric_type"])
    op.create_index("ix_metrics_weekly_tenant_id", "metrics_weekly", ["tenant_id"])
    op.create_index(
        "ix_metrics_weekly_tenant_type", "metrics_weekly", ["tenant_id", "metric_type"]
    )
    op.create_index(
        "ix_metrics_weekly_unique",
        "metrics_weekly",
        ["week_start_date", "metric_type", "tenant_id"],
        unique=True,
    )

    # Create metrics_monthly table
    op.create_table(
        "metrics_monthly",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("year", sa.Integer(), nullable=False),
        sa.Column("month", sa.Integer(), nullable=False),
        sa.Column("metric_type", sa.String(length=50), nullable=False),
        sa.Column("tenant_id", sa.Integer(), nullable=True),
        sa.Column("metric_data", sa.JSON(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(),
            server_default=sa.text("CURRENT_TIMESTAMP"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["tenant_id"], ["vendors.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )

    # Indexes for metrics_monthly
    op.create_index("ix_metrics_monthly_id", "metrics_monthly", ["id"])
    op.create_index("ix_metrics_monthly_year", "metrics_monthly", ["year"])
    op.create_index(
        "ix_metrics_monthly_metric_type", "metrics_monthly", ["metric_type"]
    )
    op.create_index("ix_metrics_monthly_tenant_id", "metrics_monthly", ["tenant_id"])
    op.create_index(
        "ix_metrics_monthly_tenant_type",
        "metrics_monthly",
        ["tenant_id", "metric_type"],
    )
    op.create_index(
        "ix_metrics_monthly_unique",
        "metrics_monthly",
        ["year", "month", "metric_type", "tenant_id"],
        unique=True,
    )


def downgrade() -> None:
    """Drop metrics tables"""

    op.drop_table("metrics_monthly")
    op.drop_table("metrics_weekly")
    op.drop_table("metrics_daily")
