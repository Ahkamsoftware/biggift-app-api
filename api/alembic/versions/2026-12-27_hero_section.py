"""home hero section: config, publish history and permissions

Revision ID: hero_section_2026_12
Revises: mockup_preview_2026_12
Create Date: 2026-12-27 10:00:00

"""
from alembic import op
import sqlalchemy as sa


revision = "hero_section_2026_12"
down_revision = "mockup_preview_2026_12"
branch_labels = None
depends_on = None

PERMISSIONS = [
    ("HERO:READ", "READ", "View the home hero section settings"),
    ("HERO:UPDATE", "UPDATE", "Edit the home hero draft and upload its images"),
    ("HERO:PUBLISH", "PUBLISH", "Publish the home hero to customers"),
]


def upgrade() -> None:
    op.create_table(
        "hero_config",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("draft", sa.JSON(), nullable=False),
        sa.Column("published", sa.JSON(), nullable=True),
        sa.Column("revision", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("published_at", sa.DateTime(), nullable=True),
        sa.Column("updated_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column("updated_by_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
    )
    op.create_table(
        "hero_config_revisions",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("document", sa.JSON(), nullable=False),
        sa.Column("published_at", sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.Column("published_by_id", sa.Integer(), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
    )
    for code, action, description in PERMISSIONS:
        op.execute(
            sa.text(
                "INSERT INTO permissions (code, module, action, description, is_active, version) "
                "VALUES (:code, 'HERO', :action, :description, true, 1) ON CONFLICT (code) DO NOTHING"
            ).bindparams(code=code, action=action, description=description)
        )


def downgrade() -> None:
    op.execute("DELETE FROM role_permissions WHERE permission_id IN (SELECT id FROM permissions WHERE module = 'HERO')")
    op.execute("DELETE FROM permissions WHERE module = 'HERO'")
    op.drop_table("hero_config_revisions")
    op.drop_table("hero_config")
