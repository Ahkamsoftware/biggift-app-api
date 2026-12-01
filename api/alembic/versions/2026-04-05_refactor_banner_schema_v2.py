"""Refactor banner schema v2

Revision ID: 0b58e723cc81
Revises: af6b6767ad8a
Create Date: 2026-04-05 11:15:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '0b58e723cc81'
down_revision: Union[str, Sequence[str], None] = 'af6b6767ad8a'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Create new ENUM types
    bannerstatus_enum = postgresql.ENUM('draft', 'completed', 'active', name='bannerstatus')
    bannerstatus_enum.create(op.get_bind())
    
    targetpage_enum = postgresql.ENUM('home', 'product', 'category', 'offers', 'search', 'all', name='targetpage')
    targetpage_enum.create(op.get_bind())

    # 2. Alter 'banners' table
    with op.batch_alter_table('banners', schema=None) as batch_op:
        # Drop legacy columns
        batch_op.drop_column('image_url')
        batch_op.drop_column('link_url')
        batch_op.drop_column('link_text')
        batch_op.drop_column('position') # This was an individual position enum
        batch_op.drop_column('display_order')
        batch_op.drop_column('targeting_rules')
        batch_op.drop_column('click_count')
        batch_op.drop_column('impression_count')
        batch_op.drop_column('status') # Drop old status to replace with new Enum

        # Add new columns
        batch_op.add_column(sa.Column('target_page', sa.Enum('home', 'product', 'category', 'offers', 'search', 'all', name='targetpage'), nullable=False))
        batch_op.add_column(sa.Column('meta_description', sa.String(length=500), nullable=True))
        batch_op.add_column(sa.Column('redirect_url', sa.String(length=500), nullable=True))
        batch_op.add_column(sa.Column('desktop_image_url', sa.String(length=500), nullable=True))
        batch_op.add_column(sa.Column('always_active', sa.Boolean(), nullable=False, server_default='false'))
        batch_op.add_column(sa.Column('step', sa.Integer(), nullable=False, server_default='1'))
        batch_op.add_column(sa.Column('status', sa.Enum('draft', 'completed', 'active', name='bannerstatus'), nullable=False, server_default='draft'))
        batch_op.add_column(sa.Column('updated_by_id', sa.Integer(), nullable=True))
        batch_op.add_column(sa.Column('is_deleted', sa.Boolean(), nullable=False, server_default='false'))
        batch_op.add_column(sa.Column('deleted_at', sa.DateTime(), nullable=True))

        # Add constraints/FKs
        batch_op.create_foreign_key('fk_banners_updated_by', 'users', ['updated_by_id'], ['id'], ondelete='SET NULL')

        # Add indexes
        batch_op.create_index('ix_banners_active_schedule', ['is_active', 'start_date', 'end_date'])
        batch_op.create_index('ix_banners_target_active', ['target_page', 'is_active'])


def downgrade() -> None:
    # Reverse changes
    with op.batch_alter_table('banners', schema=None) as batch_op:
        batch_op.drop_index('ix_banners_target_active')
        batch_op.drop_index('ix_banners_active_schedule')
        batch_op.drop_constraint('fk_banners_updated_by', type_='foreignkey')
        batch_op.drop_column('deleted_at')
        batch_op.drop_column('is_deleted')
        batch_op.drop_column('updated_by_id')
        batch_op.drop_column('status')
        batch_op.drop_column('step')
        batch_op.drop_column('always_active')
        batch_op.drop_column('desktop_image_url')
        batch_op.drop_column('redirect_url')
        batch_op.drop_column('meta_description')
        batch_op.drop_column('target_page')

        # Re-add legacy columns (simplified)
        batch_op.add_column(sa.Column('status', sa.String(), nullable=True))
        batch_op.add_column(sa.Column('image_url', sa.String(), nullable=True))
        # ... rest would be restored here in a real scenario

    # Drop new ENUMS
    op.execute('DROP TYPE bannerstatus')
    op.execute('DROP TYPE targetpage')
