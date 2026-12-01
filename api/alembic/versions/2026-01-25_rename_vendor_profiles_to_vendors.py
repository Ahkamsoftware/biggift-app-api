"""rename_vendor_profiles_to_vendors

Revision ID: 6e5c76f7b613
Revises: 2026_01_25_customizations
Create Date: 2026-01-25 09:48:47.049230

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "6e5c76f7b613"
down_revision: Union[str, Sequence[str], None] = "d55f18f54274"  # Depends on merge_migration_heads
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    op.rename_table("vendor_profiles", "vendors")


def downgrade() -> None:
    """Downgrade schema."""
    op.rename_table("vendors", "vendor_profiles")
