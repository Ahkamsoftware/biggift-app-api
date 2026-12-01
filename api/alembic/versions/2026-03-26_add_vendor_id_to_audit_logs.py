"""add vendor_id to audit_logs

Revision ID: add_vendor_id_to_audit_logs
Revises: add_queued_to_notificationstatus
Create Date: 2026-03-26 21:45:00

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'add_vendor_id_to_audit_logs'
down_revision = 'add_queued_to_notificationstatus'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Use batch operation to support SQLite
    with op.batch_alter_table('audit_logs', schema=None) as batch_op:
        batch_op.add_column(sa.Column('vendor_id', sa.Integer(), nullable=True))
        batch_op.create_foreign_key(
            'fk_audit_logs_vendor_id_vendors', 'vendors', ['vendor_id'], ['id']
        )
        batch_op.create_index('ix_audit_logs_vendor_id', ['vendor_id'], unique=False)


def downgrade() -> None:
    with op.batch_alter_table('audit_logs', schema=None) as batch_op:
        batch_op.drop_constraint('fk_audit_logs_vendor_id_vendors', type_='foreignkey')
        batch_op.drop_index('ix_audit_logs_vendor_id')
        batch_op.drop_column('vendor_id')
