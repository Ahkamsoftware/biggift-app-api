"""Store the renewed Instagram access token.

Revision ID: instagram_token_2026_12
Revises: hero_section_2026_12
"""

from alembic import op
import sqlalchemy as sa

revision = "instagram_token_2026_12"
down_revision = "hero_section_2026_12"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "instagram_token",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("token", sa.Text(), nullable=False),
        sa.Column("source_hash", sa.String(64), nullable=False),
        sa.Column("refreshed_at", sa.DateTime(), nullable=False),
    )


def downgrade() -> None:
    op.drop_table("instagram_token")
