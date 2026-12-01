"""Add newsletter table

Revision ID: add_newsletter_table
Revises: add_wishlist_tables
Create Date: 2026-02-10 21:15:00.000000

"""

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = "add_newsletter_table"
down_revision = "add_wishlist_tables"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Create newsletter_subscribers table
    op.create_table(
        "newsletter_subscribers",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=True),
        sa.Column("is_active", sa.Boolean(), nullable=False),
        sa.Column("source", sa.String(length=50), nullable=True),
        sa.Column(
            "created_at", sa.DateTime(), server_default=sa.text("now()"), nullable=False
        ),
        sa.Column("unsubscribed_at", sa.DateTime(), nullable=True),
        sa.PrimaryKeyConstraint("id"),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["users.id"],
        ),
    )
    op.create_index(
        op.f("ix_newsletter_subscribers_id"),
        "newsletter_subscribers",
        ["id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_newsletter_subscribers_email"),
        "newsletter_subscribers",
        ["email"],
        unique=True,
    )


def downgrade() -> None:
    op.drop_index(
        op.f("ix_newsletter_subscribers_email"), table_name="newsletter_subscribers"
    )
    op.drop_index(
        op.f("ix_newsletter_subscribers_id"), table_name="newsletter_subscribers"
    )
    op.drop_table("newsletter_subscribers")
