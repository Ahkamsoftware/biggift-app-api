"""Create customization system tables

Revision ID: 2026_01_25_customizations
Revises: 2026_01_25_products
Create Date: 2026-01-25 08:45:00.000000

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "2026_01_25_customizations"
down_revision: Union[str, Sequence[str], None] = "2026_01_25_order_system"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create customization system tables."""
    # SQLite Compatibility: Using String for Enums

    # 1. Branding Areas Table
    op.create_table(
        "branding_areas",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("product_id", sa.Integer(), nullable=False),
        sa.Column("area_identifier", sa.String(length=100), nullable=False),
        sa.Column("area_display_name", sa.String(length=255), nullable=False),
        sa.Column("area_description", sa.Text(), nullable=True),
        sa.Column("allowed_content_type", sa.String(length=50), nullable=False),
        sa.Column("price_impact_type", sa.String(length=50), nullable=False),
        sa.Column(
            "price_impact_value",
            sa.Numeric(precision=12, scale=2),
            nullable=False,
            server_default="0",
        ),
        sa.Column("max_width_cm", sa.Numeric(precision=6, scale=2), nullable=True),
        sa.Column("max_height_cm", sa.Numeric(precision=6, scale=2), nullable=True),
        sa.Column("allowed_file_formats", sa.JSON(), nullable=False),
        sa.Column("max_file_size_mb", sa.Integer(), nullable=False, server_default="5"),
        sa.Column(
            "min_resolution_dpi", sa.Integer(), nullable=False, server_default="300"
        ),
        sa.Column("max_text_length", sa.Integer(), nullable=True),
        sa.Column("allowed_fonts", sa.JSON(), nullable=True),
        sa.Column("placement_rules", sa.JSON(), nullable=True),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default="true"),
        sa.Column("version", sa.Integer(), nullable=False, server_default="1"),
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
        sa.ForeignKeyConstraint(["product_id"], ["products.id"]),
        sa.PrimaryKeyConstraint("id"),
    )

    op.create_index("ix_branding_areas_id", "branding_areas", ["id"])
    op.create_index("ix_branding_areas_product_id", "branding_areas", ["product_id"])
    op.create_index(
        "ix_branding_areas_product_active",
        "branding_areas",
        ["product_id", "is_active"],
    )
    op.create_index(
        "ix_branding_areas_product_identifier",
        "branding_areas",
        ["product_id", "area_identifier"],
    )

    # 2. Customizations Table
    op.create_table(
        "customizations",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("order_id", sa.Integer(), nullable=False),
        sa.Column("order_item_id", sa.Integer(), nullable=False),
        sa.Column("branding_area_id", sa.Integer(), nullable=False),
        sa.Column("branding_area_version", sa.Integer(), nullable=False),
        sa.Column("content_type", sa.String(length=50), nullable=False),
        sa.Column("logo_file_path", sa.String(length=500), nullable=True),
        sa.Column("logo_file_name", sa.String(length=255), nullable=True),
        sa.Column("logo_file_size_bytes", sa.Integer(), nullable=True),
        sa.Column("logo_file_format", sa.String(length=20), nullable=True),
        sa.Column("logo_file_hash", sa.String(length=64), nullable=True),
        sa.Column("text_content", sa.Text(), nullable=True),
        sa.Column("text_font", sa.String(length=100), nullable=True),
        sa.Column("text_color", sa.String(length=50), nullable=True),
        sa.Column("placement_data", sa.JSON(), nullable=True),
        sa.Column(
            "calculated_price",
            sa.Numeric(precision=12, scale=2),
            nullable=False,
            server_default="0",
        ),
        sa.Column("price_calculation_metadata", sa.JSON(), nullable=True),
        sa.Column(
            "status",
            sa.String(length=50),
            nullable=False,
            server_default="DRAFT",
        ),
        sa.Column("version", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("parent_customization_id", sa.Integer(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.Column("submitted_at", sa.DateTime(), nullable=True),
        sa.Column("frozen_at", sa.DateTime(), nullable=True),
        sa.Column("metadata", sa.JSON(), nullable=True),
        sa.ForeignKeyConstraint(["order_id"], ["orders.id"]),
        sa.ForeignKeyConstraint(["order_item_id"], ["order_items.id"]),
        sa.ForeignKeyConstraint(["branding_area_id"], ["branding_areas.id"]),
        sa.ForeignKeyConstraint(["parent_customization_id"], ["customizations.id"]),
        sa.PrimaryKeyConstraint("id"),
    )

    op.create_index("ix_customizations_id", "customizations", ["id"])
    op.create_index("ix_customizations_order_id", "customizations", ["order_id"])
    op.create_index(
        "ix_customizations_order_item_id", "customizations", ["order_item_id"]
    )
    op.create_index(
        "ix_customizations_branding_area_id", "customizations", ["branding_area_id"]
    )
    op.create_index("ix_customizations_status", "customizations", ["status"])
    op.create_index(
        "ix_customizations_order_status", "customizations", ["order_id", "status"]
    )
    op.create_index("ix_customizations_order_item", "customizations", ["order_item_id"])

    # 3. Visual Proofs Table
    op.create_table(
        "visual_proofs",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("customization_id", sa.Integer(), nullable=False),
        sa.Column("customization_version", sa.Integer(), nullable=False),
        sa.Column("proof_file_path", sa.String(length=500), nullable=False),
        sa.Column("proof_file_name", sa.String(length=255), nullable=False),
        sa.Column(
            "proof_file_format",
            sa.String(length=10),
            nullable=False,
            server_default="PNG",
        ),
        sa.Column("proof_file_size_bytes", sa.Integer(), nullable=False),
        sa.Column("proof_hash", sa.String(length=64), nullable=False),
        sa.Column("generation_engine", sa.String(length=100), nullable=False),
        sa.Column("generation_parameters", sa.JSON(), nullable=True),
        sa.Column(
            "status", sa.String(length=50), nullable=False, server_default="PENDING"
        ),
        sa.Column("generation_error", sa.Text(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.Column("generated_at", sa.DateTime(), nullable=True),
        sa.Column("verified_at", sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(["customization_id"], ["customizations.id"]),
        sa.PrimaryKeyConstraint("id"),
    )

    op.create_index("ix_visual_proofs_id", "visual_proofs", ["id"])
    op.create_index(
        "ix_visual_proofs_customization_id", "visual_proofs", ["customization_id"]
    )
    op.create_index(
        "ix_visual_proofs_proof_hash", "visual_proofs", ["proof_hash"], unique=True
    )
    op.create_index(
        "ix_visual_proofs_customization_version",
        "visual_proofs",
        ["customization_id", "customization_version"],
    )

    # 4. Customization Approvals Table
    op.create_table(
        "customization_approvals",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("customization_id", sa.Integer(), nullable=False),
        sa.Column("customization_version", sa.Integer(), nullable=False),
        sa.Column("visual_proof_id", sa.Integer(), nullable=False),
        sa.Column("proof_hash_at_approval", sa.String(length=64), nullable=False),
        sa.Column("decision", sa.String(length=50), nullable=False),
        sa.Column("rejection_reason", sa.String(length=50), nullable=True),
        sa.Column("rejection_notes", sa.Text(), nullable=True),
        sa.Column("approved_by_user_id", sa.Integer(), nullable=False),
        sa.Column("approver_role", sa.String(length=50), nullable=False),
        sa.Column("approver_ip_address", sa.String(length=45), nullable=False),
        sa.Column("approver_user_agent", sa.Text(), nullable=False),
        sa.Column("approval_notes", sa.Text(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["customization_id"], ["customizations.id"]),
        sa.ForeignKeyConstraint(["visual_proof_id"], ["visual_proofs.id"]),
        sa.ForeignKeyConstraint(["approved_by_user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )

    op.create_index("ix_customization_approvals_id", "customization_approvals", ["id"])
    op.create_index(
        "ix_customization_approvals_customization_id",
        "customization_approvals",
        ["customization_id"],
    )
    op.create_index(
        "ix_customization_approvals_visual_proof_id",
        "customization_approvals",
        ["visual_proof_id"],
    )
    op.create_index(
        "ix_customization_approvals_approved_by_user_id",
        "customization_approvals",
        ["approved_by_user_id"],
    )
    op.create_index(
        "ix_customization_approvals_created_at",
        "customization_approvals",
        ["created_at"],
    )
    op.create_index(
        "ix_customization_approvals_customization_decision",
        "customization_approvals",
        ["customization_id", "decision"],
    )

    # 5. Customization Audit Logs Table
    op.create_table(
        "customization_audit_logs",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("customization_id", sa.Integer(), nullable=False),
        sa.Column("event_type", sa.String(length=100), nullable=False),
        sa.Column("event_description", sa.Text(), nullable=False),
        sa.Column("actor_user_id", sa.Integer(), nullable=True),
        sa.Column("actor_role", sa.String(length=50), nullable=True),
        sa.Column("actor_ip_address", sa.String(length=45), nullable=True),
        sa.Column("old_status", sa.String(length=50), nullable=True),
        sa.Column("new_status", sa.String(length=50), nullable=True),
        sa.Column("metadata", sa.JSON(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["customization_id"], ["customizations.id"]),
        sa.ForeignKeyConstraint(["actor_user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )

    op.create_index(
        "ix_customization_audit_logs_id", "customization_audit_logs", ["id"]
    )
    op.create_index(
        "ix_customization_audit_logs_customization_id",
        "customization_audit_logs",
        ["customization_id"],
    )
    op.create_index(
        "ix_customization_audit_logs_event_type",
        "customization_audit_logs",
        ["event_type"],
    )
    op.create_index(
        "ix_customization_audit_logs_created_at",
        "customization_audit_logs",
        ["created_at"],
    )
    op.create_index(
        "ix_customization_audit_logs_customization_event",
        "customization_audit_logs",
        ["customization_id", "event_type"],
    )


def downgrade() -> None:
    """Drop customization system tables."""
    op.drop_table("customization_audit_logs")
    op.drop_table("customization_approvals")
    op.drop_table("visual_proofs")
    op.drop_table("customizations")
    op.drop_table("branding_areas")
