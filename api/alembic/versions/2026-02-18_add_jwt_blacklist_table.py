"""add_jwt_blacklist_table

Revision ID: 0218ea4360e4
Revises: c3dc6e22f467
Create Date: 2026-02-18 20:43:33.393956

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '0218ea4360e4'
down_revision: Union[str, Sequence[str], None] = 'c3dc6e22f467'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    # Create jwt_blacklist table
    op.create_table(
        'jwt_blacklist',
        sa.Column('jti', sa.String(length=36), nullable=False),
        sa.Column('expires_at', sa.DateTime(), nullable=False),
        sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.PrimaryKeyConstraint('jti')
    )
    
    # Create indexes
    op.create_index('ix_jwt_blacklist_jti', 'jwt_blacklist', ['jti'], unique=False)
    op.create_index('ix_jwt_blacklist_expires_at', 'jwt_blacklist', ['expires_at'], unique=False)


def downgrade() -> None:
    """Downgrade schema."""
    # Drop indexes
    op.drop_index('ix_jwt_blacklist_expires_at', table_name='jwt_blacklist')
    op.drop_index('ix_jwt_blacklist_jti', table_name='jwt_blacklist')
    
    # Drop table
    op.drop_table('jwt_blacklist')
