"""Add new transaction reasons to enum

Revision ID: 2026_04_17_add_reasons
Revises: 2026_04_14_order_number_seq
Create Date: 2026-04-17 14:30:00.000000

"""

from typing import Sequence, Union
from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = "2026_04_17_add_reasons"
down_revision: Union[str, Sequence[str], None] = "91f825a8d6e9"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Use op.execute to add values to the postgres enum type
    # Postgres doesn't allow adding values within a transaction, 
    # but Alembic op.execute runs with auto-commit if configured.
    # We'll use a safer approach for Postgres.
    
    op.execute("COMMIT")
    op.execute("ALTER TYPE transactionreason ADD VALUE IF NOT EXISTS 'PERSONAL_TOP_UP'")
    op.execute("ALTER TYPE transactionreason ADD VALUE IF NOT EXISTS 'ADMIN_DIRECT_CREDIT'")
    op.execute("ALTER TYPE transactionreason ADD VALUE IF NOT EXISTS 'VENDOR_TOP_UP'")
    op.execute("ALTER TYPE transactionreason ADD VALUE IF NOT EXISTS 'VOUCHER_REDEMPTION'")
    op.execute("ALTER TYPE transactionreason ADD VALUE IF NOT EXISTS 'LOYALTY_EARNING'")


def downgrade() -> None:
    # Enum values cannot be easily removed in Postgres without recreating the type.
    # Usually we leave them as they don't affect existing logic.
    pass
