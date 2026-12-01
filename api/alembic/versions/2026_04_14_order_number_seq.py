"""Add order_number_seq sequence for race-condition-free order number generation

Revision ID: 2026_04_14_order_number_seq
Revises: (set to the latest head)
Create Date: 2026-04-14

Why: The previous _generate_order_number() used COUNT(*)+1 which causes
duplicate order numbers under concurrent checkouts. A DB sequence is
atomic and never duplicates, even under high concurrency.
"""
from alembic import op
from sqlalchemy import text

# revision identifiers
revision = '2026_04_14_order_number_seq'
down_revision = 'merge_heads_for_currency'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Find the current highest order number to avoid collisions
    # e.g. if highest is ORD-2026-00013, we start at 14
    conn = op.get_bind()

    # Extract the numeric part from existing order numbers
    result = conn.execute(text("""
        SELECT COALESCE(
            MAX(
                CAST(
                    SPLIT_PART(order_number, '-', 3) AS INTEGER
                )
            ),
            0
        )
        FROM orders
        WHERE order_number ~ '^ORD-[0-9]{4}-[0-9]+$'
    """))
    max_seq = result.scalar() or 0
    start_val = max_seq + 1

    # Create a dedicated sequence, starting after the current max
    conn.execute(text(f"""
        CREATE SEQUENCE IF NOT EXISTS order_number_seq
            START WITH {start_val}
            INCREMENT BY 1
            MINVALUE 1
            NO MAXVALUE
            NO CYCLE;
    """))


def downgrade() -> None:
    op.execute(text("DROP SEQUENCE IF EXISTS order_number_seq;"))
