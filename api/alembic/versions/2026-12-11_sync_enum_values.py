"""add enum values the code writes but the database types lack

Wallet ledger entries write audit rows with entity WALLET and fail without it;
the other labels are used by audit middleware, products, themes and enquiries.

Revision ID: sync_enum_values_2026_12
Revises: a1b2c3d4e5f6
Create Date: 2026-12-11 17:00:00

"""
from alembic import op


# revision identifiers, used by Alembic.
revision = "sync_enum_values_2026_12"
down_revision = "a1b2c3d4e5f6"
branch_labels = None
depends_on = None


MISSING = {
    "auditentity": ["CATEGORY", "ENQUIRY", "LEDGER", "VOUCHER", "WALLET"],
    "auditaction": ["REDEEM", "STOCK_ADJUST", "TOP_UP", "TRANSFER"],
    "productstatus": ["DISCONTINUED"],
    "visibilitytype": ["ASSIGNED_ONLY", "VENDOR_INTERNAL"],
    "contenttype": ["BOTH", "LOGO", "NONE", "TEXT"],
    "notificationchannel": ["PUSH", "SMS"],
    "enquirystatus": ["CLOSED"],
}


def upgrade() -> None:
    if op.get_bind().engine.name != "postgresql":
        return
    # ADD VALUE cannot run inside a transaction block on older Postgres.
    with op.get_context().autocommit_block():
        for enum_type, labels in MISSING.items():
            for label in labels:
                op.execute(f"ALTER TYPE {enum_type} ADD VALUE IF NOT EXISTS '{label}'")


def downgrade() -> None:
    pass  # Postgres cannot drop enum values.
