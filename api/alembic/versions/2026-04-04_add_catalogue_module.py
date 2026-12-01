"""Add catalogue module

Revision ID: 81031885a1a1
Revises: add_category_image_fields
Create Date: 2026-04-04 15:50:05.572006

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '81031885a1a1'
down_revision: Union[str, Sequence[str], None] = 'add_category_image_fields'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    # Create catalogues table
    op.create_table('catalogues',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('title', sa.String(length=200), nullable=False),
        sa.Column('slug', sa.String(length=200), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('product_count', sa.Integer(), nullable=False),
        sa.Column('price_range', sa.String(length=100), nullable=True),
        sa.Column('pages', sa.Integer(), nullable=False),
        sa.Column('status', sa.Enum('DRAFT', 'PUBLISHED', 'ARCHIVED', name='cataloguestatus', native_enum=False, length=50), nullable=False),
        sa.Column('is_featured', sa.Boolean(), nullable=False),
        sa.Column('published_at', sa.DateTime(), nullable=True),
        sa.Column('meta_description', sa.String(length=500), nullable=True),
        sa.Column('file_url', sa.String(length=500), nullable=True),
        sa.Column('file_public_id', sa.String(length=255), nullable=True),
        sa.Column('thumbnail_url', sa.String(length=500), nullable=True),
        sa.Column('thumbnail_public_id', sa.String(length=255), nullable=True),
        sa.Column('category_id', sa.Integer(), nullable=False),
        sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['category_id'], ['categories.id'], ),
        sa.PrimaryKeyConstraint('id')
    )
    
    with op.batch_alter_table('catalogues', schema=None) as batch_op:
        batch_op.create_index(batch_op.f('ix_catalogues_category_id'), ['category_id'], unique=False)
        batch_op.create_index(batch_op.f('ix_catalogues_id'), ['id'], unique=False)
        batch_op.create_index(batch_op.f('ix_catalogues_is_featured'), ['is_featured'], unique=False)
        batch_op.create_index(batch_op.f('ix_catalogues_slug'), ['slug'], unique=True)
        batch_op.create_index(batch_op.f('ix_catalogues_status'), ['status'], unique=False)

    # Create catalogue_themes M2M association table
    op.create_table('catalogue_themes',
        sa.Column('catalogue_id', sa.Integer(), nullable=False),
        sa.Column('theme_id', sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(['catalogue_id'], ['catalogues.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['theme_id'], ['themes.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('catalogue_id', 'theme_id')
    )


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_table('catalogue_themes')
    with op.batch_alter_table('catalogues', schema=None) as batch_op:
        batch_op.drop_index(batch_op.f('ix_catalogues_status'))
        batch_op.drop_index(batch_op.f('ix_catalogues_slug'))
        batch_op.drop_index(batch_op.f('ix_catalogues_is_featured'))
        batch_op.drop_index(batch_op.f('ix_catalogues_id'))
        batch_op.drop_index(batch_op.f('ix_catalogues_category_id'))

    op.drop_table('catalogues')
    # ### end Alembic commands ###
