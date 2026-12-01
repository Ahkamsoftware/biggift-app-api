"""add queued to notificationstatus

Revision ID: add_queued_to_notificationstatus
Revises: fix_notificationtype_enum
Create Date: 2026-03-26 21:40:00

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'add_queued_to_notificationstatus'
down_revision = 'fix_notificationtype_enum'
branch_labels = None
depends_on = None


def upgrade() -> None:
    conn = op.get_bind()
    if conn.engine.name == 'postgresql':
        op.execute("ALTER TYPE notificationstatus ADD VALUE IF NOT EXISTS 'QUEUED'")


def downgrade() -> None:
    pass # Removing values from ENUMs is not directly supported in Postgres
