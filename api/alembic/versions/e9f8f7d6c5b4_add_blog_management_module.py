"""Add blog management module

Revision ID: e9f8f7d6c5b4
Revises: 0b58e723cc81
Create Date: 2026-04-05 12:40:00.000000

"""
from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = 'e9f8f7d6c5b4'
down_revision: Union[str, Sequence[str], None] = '0b58e723cc81'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Clean up any existing ENUM types from failed attempts
    op.execute("DROP TYPE IF EXISTS blogstatus CASCADE")
    op.execute("DROP TYPE IF EXISTS blogtargetpage CASCADE")

    # 2. Create new ENUM types
    sa.Enum('draft', 'published', name='blogstatus').create(op.get_bind())
    sa.Enum('home', 'category', 'product', 'landing', name='blogtargetpage').create(op.get_bind())

    # 3. Create 'blogs' table (no server_defaults for ENUM columns to avoid casting issues)
    op.create_table(
        'blogs',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(length=255), nullable=False),
        sa.Column('slug', sa.String(length=255), nullable=False),
        sa.Column('target_page', sa.Text(), nullable=False), 
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('content_blocks', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('meta_description', sa.String(length=160), nullable=True),
        sa.Column('redirect_url', sa.String(length=500), nullable=True),
        sa.Column('desktop_image_url', sa.String(length=500), nullable=True),
        sa.Column('mobile_image_url', sa.String(length=500), nullable=True),
        sa.Column('thumbnail_url', sa.String(length=500), nullable=True),
        sa.Column('is_active', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('always_active', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('start_date', sa.DateTime(), nullable=True),
        sa.Column('end_date', sa.DateTime(), nullable=True),
        sa.Column('step', sa.Integer(), nullable=False, server_default='1'),
        sa.Column('status', sa.Text(), nullable=False), 
        sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.Column('created_by_id', sa.Integer(), nullable=True),
        sa.Column('updated_by_id', sa.Integer(), nullable=True),
        sa.Column('is_deleted', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('deleted_at', sa.DateTime(), nullable=True),
        sa.ForeignKeyConstraint(['created_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.ForeignKeyConstraint(['updated_by_id'], ['users.id'], ondelete='SET NULL'),
        sa.PrimaryKeyConstraint('id')
    )

    # 4. Alter columns to use the ENUM types and apply defaults
    op.execute("ALTER TABLE blogs ALTER COLUMN target_page TYPE blogtargetpage USING target_page::blogtargetpage")
    op.execute("ALTER TABLE blogs ALTER COLUMN status TYPE blogstatus USING status::blogstatus")
    
    # 5. Apply server defaults
    op.execute("ALTER TABLE blogs ALTER COLUMN status SET DEFAULT 'draft'::blogstatus")

    # 5. Create Indexes
    op.create_index(op.f('ix_blogs_id'), 'blogs', ['id'], unique=False)
    op.create_index(op.f('ix_blogs_slug'), 'blogs', ['slug'], unique=True)
    op.create_index(op.f('ix_blogs_is_active'), 'blogs', ['is_active'], unique=False)
    op.create_index(op.f('ix_blogs_target_page'), 'blogs', ['target_page'], unique=False)
    op.create_index(op.f('ix_blogs_status'), 'blogs', ['status'], unique=False)
    op.create_index(op.f('ix_blogs_is_deleted'), 'blogs', ['is_deleted'], unique=False)
    op.create_index(op.f('ix_blogs_start_date'), 'blogs', ['start_date'], unique=False)
    op.create_index(op.f('ix_blogs_end_date'), 'blogs', ['end_date'], unique=False)
    
    # Composite Indexes
    op.create_index('ix_blogs_active_schedule', 'blogs', ['is_active', 'start_date', 'end_date'], unique=False)
    op.create_index('ix_blogs_target_active', 'blogs', ['target_page', 'is_active'], unique=False)


def downgrade() -> None:
    # 1. Drop table
    op.drop_table('blogs')

    # 2. Drop ENUMS
    op.execute('DROP TYPE blogstatus')
    op.execute('DROP TYPE blogtargetpage')
