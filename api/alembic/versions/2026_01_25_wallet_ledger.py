"""Create wallet and ledger tables

Revision ID: 2026_01_25_wallet_ledger
Revises: 58c8ac1402f5
Create Date: 2026-01-25 07:50:00.000000

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql, sqlite

# revision identifiers, used by Alembic.
revision: str = "2026_01_25_wallet_ledger"
down_revision: Union[str, Sequence[str], None] = "6e5c76f7b613"  # Depends on rename_vendor_profiles_to_vendors
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create wallet and ledger tables."""

    # Check if running on Postgres to create Enums optionally,
    # but for SQLite we just proceed as they are mapped to VARCHAR.

    # Create wallets table
    op.create_table(
        "wallets",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column(
            "wallet_type", sa.String(length=50), nullable=False
        ),  # ENUM as String
        sa.Column("vendor_id", sa.Integer(), nullable=False),
        sa.Column("employee_id", sa.Integer(), nullable=True),
        sa.Column(
            "status", sa.String(length=50), nullable=False, server_default="ACTIVE"
        ),  # ENUM as String
        sa.Column("version", sa.Integer(), nullable=False, server_default="1"),
        sa.Column(
            "created_at",
            sa.DateTime(),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.Column("closed_at", sa.DateTime(), nullable=True),
        sa.Column("closed_reason", sa.String(length=500), nullable=True),
        sa.ForeignKeyConstraint(["vendor_id"], ["vendors.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(
            ["employee_id"], ["employee_profiles.id"], ondelete="RESTRICT"
        ),
        sa.PrimaryKeyConstraint("id"),
        sa.CheckConstraint(
            "(wallet_type = 'EMPLOYEE' AND employee_id IS NOT NULL) OR "
            "(wallet_type != 'EMPLOYEE' AND employee_id IS NULL)",
            name="ck_employee_id_consistency",
        ),
    )

    # Create indexes for wallets
    op.create_index("ix_wallets_id", "wallets", ["id"])
    op.create_index("ix_wallets_wallet_type", "wallets", ["wallet_type"])
    op.create_index("ix_wallets_vendor_id", "wallets", ["vendor_id"])
    op.create_index("ix_wallets_employee_id", "wallets", ["employee_id"])
    op.create_index("ix_wallets_status", "wallets", ["status"])
    op.create_index("ix_wallets_vendor_status", "wallets", ["vendor_id", "status"])
    op.create_index("ix_wallets_vendor_type", "wallets", ["vendor_id", "wallet_type"])

    # Create unique constraints with partial index support
    # (Using text for WHERE clause which works for both mostly, but distinct syntax for params)
    op.create_index(
        "uq_vendor_wallet",
        "wallets",
        ["vendor_id", "wallet_type"],
        unique=True,
        postgresql_where=sa.text("wallet_type = 'VENDOR'"),
        sqlite_where=sa.text("wallet_type = 'VENDOR'"),
    )
    op.create_index(
        "uq_employee_wallet",
        "wallets",
        ["employee_id"],
        unique=True,
        postgresql_where=sa.text("employee_id IS NOT NULL"),
        sqlite_where=sa.text("employee_id IS NOT NULL"),
    )

    # Create ledger_entries table
    op.create_table(
        "ledger_entries",
        sa.Column("id", sa.BigInteger(), nullable=False),
        sa.Column("transaction_id", sa.String(length=36), nullable=False),
        sa.Column("wallet_id", sa.Integer(), nullable=False),
        sa.Column("vendor_id", sa.Integer(), nullable=False),
        sa.Column("type", sa.String(length=50), nullable=False),  # ENUM
        sa.Column("amount", sa.Numeric(precision=15, scale=2), nullable=False),
        sa.Column("reason", sa.String(length=50), nullable=False),  # ENUM
        sa.Column("reference", sa.String(length=200), nullable=False),
        sa.Column("extra_data", sa.JSON(), nullable=True),  # Generic JSON
        sa.Column("idempotency_key", sa.String(length=200), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(),
            server_default=sa.text("(CURRENT_TIMESTAMP)"),
            nullable=False,
        ),
        sa.Column("created_by", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(["wallet_id"], ["wallets.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["vendor_id"], ["vendors.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["created_by"], ["users.id"], ondelete="RESTRICT"),
        sa.PrimaryKeyConstraint("id"),
        sa.CheckConstraint("amount > 0", name="ck_ledger_amount_positive"),
    )

    # Create indexes for ledger_entries
    op.create_index("ix_ledger_entries_id", "ledger_entries", ["id"])
    op.create_index(
        "ix_ledger_entries_transaction_id", "ledger_entries", ["transaction_id"]
    )
    op.create_index("ix_ledger_entries_wallet_id", "ledger_entries", ["wallet_id"])
    op.create_index("ix_ledger_entries_vendor_id", "ledger_entries", ["vendor_id"])
    op.create_index("ix_ledger_entries_type", "ledger_entries", ["type"])
    op.create_index("ix_ledger_entries_reason", "ledger_entries", ["reason"])
    op.create_index("ix_ledger_entries_reference", "ledger_entries", ["reference"])
    op.create_index(
        "ix_ledger_entries_idempotency_key",
        "ledger_entries",
        ["idempotency_key"],
        unique=True,
    )
    op.create_index("ix_ledger_entries_created_at", "ledger_entries", ["created_at"])

    # Composite indexes
    op.create_index(
        "ix_ledger_wallet_created", "ledger_entries", ["wallet_id", "created_at"]
    )
    op.create_index(
        "ix_ledger_vendor_created", "ledger_entries", ["vendor_id", "created_at"]
    )
    op.create_index("ix_ledger_vendor_type", "ledger_entries", ["vendor_id", "type"])
    op.create_index(
        "ix_ledger_transaction_type", "ledger_entries", ["transaction_id", "type"]
    )
    op.create_index(
        "ix_ledger_wallet_type_amount",
        "ledger_entries",
        ["wallet_id", "type", "amount"],
    )


def downgrade() -> None:
    """Drop wallet and ledger tables."""
    # Drop tables
    op.drop_table("ledger_entries")
    op.drop_table("wallets")
    # No ENUM drops needed for SQLite
