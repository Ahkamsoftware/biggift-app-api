"""Add missing fields to admin_profiles

Revision ID: 770cf3fe7302
Revises: 2026_03_01_themes_wizard
Create Date: 2026-03-19 12:30:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = '770cf3fe7302'
down_revision = '2026_03_01_themes_wizard'
branch_labels = None
depends_on = None


def upgrade():
    op.add_column('admin_profiles', sa.Column('phone', sa.String(20), nullable=True))
    op.add_column('admin_profiles', sa.Column('bio', sa.Text(), nullable=True))
    op.add_column('admin_profiles', sa.Column('location', sa.String(255), nullable=True))


def downgrade():
    op.drop_column('admin_profiles', 'location')
    op.drop_column('admin_profiles', 'bio')
    op.drop_column('admin_profiles', 'phone')
