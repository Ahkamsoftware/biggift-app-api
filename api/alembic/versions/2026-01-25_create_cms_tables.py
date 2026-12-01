"""Create CMS tables only

Revision ID: cms_tables_v1
Revises: b4f10fb39ed9
Create Date: 2026-01-25 12:30:00

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "cms_tables_v1"
down_revision: Union[str, Sequence[str], None] = "e0d0f682a367"  # Changed to depend on add_missing_performance_indexes
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create CMS tables."""

    # Create cms_content table
    op.create_table(
        "cms_content",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column(
            "content_type",
            sa.Enum(
                "BANNER",
                "BLOG",
                "CASE_STUDY",
                "CATALOGUE",
                "STATIC_PAGE",
                name="contenttype",
            ),
            nullable=False,
        ),
        sa.Column("title", sa.String(length=255), nullable=False),
        sa.Column("slug", sa.String(length=255), nullable=False),
        sa.Column("content", sa.Text(), nullable=True),
        sa.Column("excerpt", sa.String(length=500), nullable=True),
        sa.Column(
            "status",
            sa.Enum(
                "DRAFT",
                "REVIEW",
                "PUBLISHED",
                "UNPUBLISHED",
                "ARCHIVED",
                name="contentstatus",
            ),
            nullable=False,
        ),
        sa.Column("meta_title", sa.String(length=70), nullable=True),
        sa.Column("meta_description", sa.String(length=200), nullable=True),
        sa.Column("canonical_url", sa.String(length=500), nullable=True),
        sa.Column("og_title", sa.String(length=60), nullable=True),
        sa.Column("og_description", sa.String(length=200), nullable=True),
        sa.Column("og_image_url", sa.String(length=500), nullable=True),
        sa.Column("scheduled_publish_at", sa.DateTime(), nullable=True),
        sa.Column("scheduled_unpublish_at", sa.DateTime(), nullable=True),
        sa.Column("is_always_active", sa.Boolean(), nullable=False, server_default="1"),
        sa.Column("published_at", sa.DateTime(), nullable=True),
        sa.Column("unpublished_at", sa.DateTime(), nullable=True),
        sa.Column("unpublish_reason", sa.Text(), nullable=True),
        sa.Column("version", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("created_by", sa.Integer(), nullable=False),
        sa.Column("updated_by", sa.Integer(), nullable=True),
        sa.Column("reviewed_by", sa.Integer(), nullable=True),
        sa.Column("published_by", sa.Integer(), nullable=True),
        sa.Column("review_notes", sa.Text(), nullable=True),
        sa.Column("rejection_reason", sa.Text(), nullable=True),
        sa.Column("metadata", sa.JSON(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["created_by"], ["users.id"]),
        sa.ForeignKeyConstraint(["updated_by"], ["users.id"]),
        sa.ForeignKeyConstraint(["reviewed_by"], ["users.id"]),
        sa.ForeignKeyConstraint(["published_by"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_cms_content_id", "cms_content", ["id"])
    op.create_index("ix_cms_content_slug", "cms_content", ["slug"], unique=True)
    op.create_index("ix_cms_content_status", "cms_content", ["status"])
    op.create_index("ix_cms_content_type", "cms_content", ["content_type"])
    op.create_index(
        "ix_cms_content_scheduled_publish", "cms_content", ["scheduled_publish_at"]
    )
    op.create_index(
        "ix_cms_content_scheduled_unpublish", "cms_content", ["scheduled_unpublish_at"]
    )

    # Create cms_content_versions table
    op.create_table(
        "cms_content_versions",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("content_id", sa.Integer(), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("snapshot_data", sa.JSON(), nullable=False),
        sa.Column("published_by", sa.Integer(), nullable=False),
        sa.Column("published_at", sa.DateTime(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["content_id"], ["cms_content.id"]),
        sa.ForeignKeyConstraint(["published_by"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("content_id", "version", name="uq_content_version"),
    )
    op.create_index(
        "ix_cms_content_versions_content_id_version",
        "cms_content_versions",
        ["content_id", "version"],
    )

    # Create cms_media table
    op.create_table(
        "cms_media",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column(
            "media_type",
            sa.Enum("IMAGE", "PDF", "VIDEO", name="mediatype"),
            nullable=False,
        ),
        sa.Column("filename", sa.String(length=255), nullable=False),
        sa.Column("original_filename", sa.String(length=255), nullable=False),
        sa.Column("file_path", sa.String(length=500), nullable=False),
        sa.Column("file_size", sa.Integer(), nullable=False),
        sa.Column("mime_type", sa.String(length=100), nullable=False),
        sa.Column("width", sa.Integer(), nullable=True),
        sa.Column("height", sa.Integer(), nullable=True),
        sa.Column(
            "status",
            sa.Enum("ACTIVE", "UNUSED", "DEPRECATED", "DELETED", name="mediastatus"),
            nullable=False,
        ),
        sa.Column("variants", sa.JSON(), nullable=True),
        sa.Column("uploaded_by", sa.Integer(), nullable=False),
        sa.Column("alt_text", sa.String(length=255), nullable=True),
        sa.Column("caption", sa.Text(), nullable=True),
        sa.Column("metadata", sa.JSON(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.Column("deleted_at", sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(["uploaded_by"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_cms_media_id", "cms_media", ["id"])
    op.create_index("ix_cms_media_type", "cms_media", ["media_type"])
    op.create_index("ix_cms_media_status", "cms_media", ["status"])

    # Create cms_content_media junction table
    op.create_table(
        "cms_content_media",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("content_id", sa.Integer(), nullable=False),
        sa.Column("media_id", sa.Integer(), nullable=False),
        sa.Column(
            "role", sa.String(length=50), nullable=False, server_default="attachment"
        ),
        sa.Column("display_order", sa.Integer(), nullable=False, server_default="0"),
        sa.Column(
            "created_at",
            sa.DateTime(),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["content_id"], ["cms_content.id"]),
        sa.ForeignKeyConstraint(["media_id"], ["cms_media.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint(
            "content_id", "media_id", "role", name="uq_content_media_role"
        ),
    )
    op.create_index(
        "ix_cms_content_media_content_id", "cms_content_media", ["content_id"]
    )
    op.create_index("ix_cms_content_media_media_id", "cms_content_media", ["media_id"])

    # Create cms_content_visibility table
    op.create_table(
        "cms_content_visibility",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("content_id", sa.Integer(), nullable=False),
        sa.Column("is_public", sa.Boolean(), nullable=False, server_default="1"),
        sa.Column("tenant_id", sa.Integer(), nullable=True),
        sa.Column("segment_criteria", sa.JSON(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["content_id"], ["cms_content.id"]),
        sa.ForeignKeyConstraint(["tenant_id"], ["vendors.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_cms_content_visibility_content_id", "cms_content_visibility", ["content_id"]
    )
    op.create_index(
        "ix_cms_content_visibility_tenant_id", "cms_content_visibility", ["tenant_id"]
    )

    # Create cms_leads table
    op.create_table(
        "cms_leads",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("source", sa.String(length=100), nullable=False),
        sa.Column("content_id", sa.Integer(), nullable=True),
        sa.Column("user_id", sa.Integer(), nullable=True),
        sa.Column("name", sa.String(length=255), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("phone", sa.String(length=20), nullable=False),
        sa.Column("company", sa.String(length=255), nullable=True),
        sa.Column("designation", sa.String(length=100), nullable=True),
        sa.Column("message", sa.Text(), nullable=True),
        sa.Column("consent_given", sa.Boolean(), nullable=False),
        sa.Column("ip_address", sa.String(length=45), nullable=True),
        sa.Column("user_agent", sa.Text(), nullable=True),
        sa.Column("referrer", sa.String(length=500), nullable=True),
        sa.Column("utm_source", sa.String(length=100), nullable=True),
        sa.Column("utm_medium", sa.String(length=100), nullable=True),
        sa.Column("utm_campaign", sa.String(length=100), nullable=True),
        sa.Column("utm_term", sa.String(length=100), nullable=True),
        sa.Column("utm_content", sa.String(length=100), nullable=True),
        sa.Column("lead_score", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("enrichment_data", sa.JSON(), nullable=True),
        sa.Column(
            "status",
            sa.Enum(
                "NEW", "CONTACTED", "QUALIFIED", "CONVERTED", "LOST", name="leadstatus"
            ),
            nullable=False,
        ),
        sa.Column("assigned_to", sa.Integer(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["content_id"], ["cms_content.id"]),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"]),
        sa.ForeignKeyConstraint(["assigned_to"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_cms_leads_id", "cms_leads", ["id"])
    op.create_index("ix_cms_leads_source", "cms_leads", ["source"])
    op.create_index("ix_cms_leads_email", "cms_leads", ["email"])
    op.create_index("ix_cms_leads_status", "cms_leads", ["status"])
    op.create_index("ix_cms_leads_created_at", "cms_leads", ["created_at"])
    op.create_index(
        "ix_cms_leads_email_created_at", "cms_leads", ["email", "created_at"]
    )

    # Create cms_enquiries table
    op.create_table(
        "cms_enquiries",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("lead_id", sa.Integer(), nullable=False),
        sa.Column(
            "enquiry_type",
            sa.Enum(
                "BULK_ORDER",
                "CUSTOM_GIFT",
                "PARTNERSHIP",
                "GENERAL",
                name="enquirytype",
            ),
            nullable=False,
        ),
        sa.Column("subject", sa.String(length=255), nullable=False),
        sa.Column("message", sa.Text(), nullable=False),
        sa.Column("budget_range", sa.String(length=50), nullable=True),
        sa.Column("timeline", sa.DateTime(), nullable=True),
        sa.Column("attachments", sa.JSON(), nullable=True),
        sa.Column(
            "status",
            sa.Enum(
                "NEW",
                "ASSIGNED",
                "IN_PROGRESS",
                "QUOTED",
                "CLOSED_WON",
                "CLOSED_LOST",
                name="enquirystatus",
            ),
            nullable=False,
        ),
        sa.Column("assigned_to", sa.Integer(), nullable=True),
        sa.Column("response_count", sa.Integer(), nullable=False, server_default="0"),
        sa.Column("last_response_at", sa.DateTime(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["lead_id"], ["cms_leads.id"]),
        sa.ForeignKeyConstraint(["assigned_to"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_cms_enquiries_id", "cms_enquiries", ["id"])
    op.create_index("ix_cms_enquiries_lead_id", "cms_enquiries", ["lead_id"])
    op.create_index("ix_cms_enquiries_type", "cms_enquiries", ["enquiry_type"])
    op.create_index("ix_cms_enquiries_status", "cms_enquiries", ["status"])
    op.create_index("ix_cms_enquiries_created_at", "cms_enquiries", ["created_at"])


def downgrade() -> None:
    """Drop CMS tables."""
    op.drop_table("cms_enquiries")
    op.drop_table("cms_leads")
    op.drop_table("cms_content_visibility")
    op.drop_table("cms_content_media")
    op.drop_table("cms_media")
    op.drop_table("cms_content_versions")
    op.drop_table("cms_content")
