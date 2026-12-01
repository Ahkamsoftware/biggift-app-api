"""
Add banners table

Revision ID: add_banners_table
Revises: previous_revision
Create Date: 2026-02-10 20:00:00.000000

"""

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = "add_banners_table"
down_revision = "add_stock_reservations"  # Updated to link to latest migration
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Create banners table
    op.create_table(
        "banners",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("image_url", sa.String(length=500), nullable=False),
        sa.Column("mobile_image_url", sa.String(length=500), nullable=True),
        sa.Column("link_url", sa.String(length=500), nullable=True),
        sa.Column("link_text", sa.String(length=100), nullable=True),
        sa.Column(
            "position",
            sa.Enum(
                "HERO",
                "SIDEBAR",
                "FOOTER",
                "POPUP",
                "INLINE",
                name="bannerposition",
                native_enum=False,
            ),
            nullable=False,
        ),
        sa.Column("display_order", sa.Integer(), nullable=False),
        sa.Column(
            "status",
            sa.Enum(
                "DRAFT",
                "ACTIVE",
                "SCHEDULED",
                "EXPIRED",
                "PAUSED",
                name="bannerstatus",
                native_enum=False,
            ),
            nullable=False,
        ),
        sa.Column("is_active", sa.Boolean(), nullable=False),
        sa.Column("start_date", sa.DateTime(), nullable=True),
        sa.Column("end_date", sa.DateTime(), nullable=True),
        sa.Column("targeting_rules", sa.JSON(), nullable=True),
        sa.Column("click_count", sa.Integer(), nullable=False),
        sa.Column("impression_count", sa.Integer(), nullable=False),
        sa.Column(
            "created_at", sa.DateTime(), server_default=sa.text("now()"), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(), server_default=sa.text("now()"), nullable=False
        ),
        sa.Column("created_by_id", sa.Integer(), nullable=True),
        sa.ForeignKeyConstraint(
            ["created_by_id"],
            ["users.id"],
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_banners_id"), "banners", ["id"], unique=False)
    op.create_index(
        "ix_banners_position_active", "banners", ["position", "is_active"], unique=False
    )
    op.create_index(
        "ix_banners_status_dates",
        "banners",
        ["status", "start_date", "end_date"],
        unique=False,
    )

    # Create banner_clicks table
    op.create_table(
        "banner_clicks",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("banner_id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=True),
        sa.Column("session_id", sa.String(length=100), nullable=False),
        sa.Column("ip_address", sa.String(length=45), nullable=True),
        sa.Column("user_agent", sa.String(length=500), nullable=True),
        sa.Column("referrer", sa.String(length=500), nullable=True),
        sa.Column("page", sa.String(length=500), nullable=True),
        sa.Column("device_type", sa.String(length=20), nullable=True),
        sa.Column(
            "clicked_at", sa.DateTime(), server_default=sa.text("now()"), nullable=False
        ),
        sa.ForeignKeyConstraint(["banner_id"], ["banners.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_banner_clicks_id"), "banner_clicks", ["id"], unique=False)
    op.create_index(
        "ix_banner_clicks_banner_date",
        "banner_clicks",
        ["banner_id", "clicked_at"],
        unique=False,
    )
    op.create_index(
        op.f("ix_banner_clicks_clicked_at"),
        "banner_clicks",
        ["clicked_at"],
        unique=False,
    )
    op.create_index(
        "ix_banner_clicks_user",
        "banner_clicks",
        ["user_id", "clicked_at"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index("ix_banner_clicks_user", table_name="banner_clicks")
    op.drop_index(op.f("ix_banner_clicks_clicked_at"), table_name="banner_clicks")
    op.drop_index("ix_banner_clicks_banner_date", table_name="banner_clicks")
    op.drop_index(op.f("ix_banner_clicks_id"), table_name="banner_clicks")
    op.drop_table("banner_clicks")
    op.drop_index("ix_banners_status_dates", table_name="banners")
    op.drop_index("ix_banners_position_active", table_name="banners")
    op.drop_index(op.f("ix_banners_id"), table_name="banners")
    op.drop_table("banners")
