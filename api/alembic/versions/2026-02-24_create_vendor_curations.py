"""create_vendor_curations_and_merge

Revision ID: f1e2d3c4b5a6
Revises: cd1ef7a2b9f3, aec953a56dcc
Create Date: 2026-02-24 19:30:00.000000

Merges multiple heads and creates vendor_curations table if missing.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'f1e2d3c4b5a6'
down_revision: Union[str, Sequence[str], None] = ('cd1ef7a2b9f3', 'aec953a56dcc')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create vendor_curations table if it doesn't exist."""
    
    # Create table using raw SQL with IF NOT EXISTS
    op.execute("""
        CREATE TABLE IF NOT EXISTS vendor_curations (
            id SERIAL PRIMARY KEY,
            vendor_id INTEGER NOT NULL REFERENCES vendors(id) ON DELETE CASCADE,
            product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
            created_at TIMESTAMP NOT NULL DEFAULT NOW(),
            created_by_id INTEGER NOT NULL,
            CONSTRAINT uq_vendor_product_curation UNIQUE (vendor_id, product_id)
        );
    """)
    
    # Create indexes if they don't exist
    op.execute("""
        CREATE INDEX IF NOT EXISTS ix_vendor_curations_id 
        ON vendor_curations (id);
    """)
    
    op.execute("""
        CREATE INDEX IF NOT EXISTS ix_vendor_curations_vendor_id 
        ON vendor_curations (vendor_id);
    """)
    
    op.execute("""
        CREATE INDEX IF NOT EXISTS ix_vendor_curations_product_id 
        ON vendor_curations (product_id);
    """)


def downgrade() -> None:
    """Drop vendor_curations table."""
    op.execute("DROP TABLE IF EXISTS vendor_curations CASCADE;")
