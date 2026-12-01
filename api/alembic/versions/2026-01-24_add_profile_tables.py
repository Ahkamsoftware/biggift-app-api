"""Add profile tables

Revision ID: add_profile_tables
Revises: d80be34e196b
Create Date: 2026-01-24 14:40:00.000000

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = "add_profile_tables"
down_revision: Union[str, None] = "d80be34e196b"  # RBAC tables revision
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create VendorTier enum
    vendor_tier_enum = postgresql.ENUM(
        "BRONZE", "SILVER", "GOLD", "PLATINUM", name="vendortier", create_type=False
    )
    vendor_tier_enum.create(op.get_bind(), checkfirst=True)

    # Create admin_profiles table
    op.create_table(
        "admin_profiles",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("display_name", sa.String(length=200), nullable=False),
        sa.Column("title", sa.String(length=100), nullable=True),
        sa.Column("department", sa.String(length=100), nullable=True),
        sa.Column("managed_organization_id", sa.Integer(), nullable=True),
        sa.Column("admin_settings", sa.JSON(), nullable=True),
        sa.Column(
            "created_at", sa.DateTime(), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(), server_default=sa.func.now(), nullable=False
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id"),
    )
    op.create_index(
        op.f("ix_admin_profiles_id"), "admin_profiles", ["id"], unique=False
    )
    op.create_index(
        op.f("ix_admin_profiles_user_id"), "admin_profiles", ["user_id"], unique=False
    )

    # Create vendor_profiles table
    op.create_table(
        "vendor_profiles",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("company_name", sa.String(length=200), nullable=False),
        sa.Column(
            "business_registration_number", sa.String(length=100), nullable=False
        ),
        sa.Column("tax_id", sa.String(length=100), nullable=False),
        sa.Column("business_address", sa.Text(), nullable=True),
        sa.Column("company_logo_url", sa.String(length=500), nullable=True),
        sa.Column("payment_terms", sa.JSON(), nullable=True),
        sa.Column("bank_details", sa.JSON(), nullable=True),
        sa.Column(
            "vendor_tier", vendor_tier_enum, nullable=False, server_default="BRONZE"
        ),
        sa.Column("is_verified", sa.Boolean(), nullable=False, server_default="false"),
        sa.Column("verified_at", sa.DateTime(), nullable=True),
        sa.Column(
            "created_at", sa.DateTime(), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(), server_default=sa.func.now(), nullable=False
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id"),
        sa.UniqueConstraint("business_registration_number"),
    )
    op.create_index(
        op.f("ix_vendor_profiles_id"), "vendor_profiles", ["id"], unique=False
    )
    op.create_index(
        op.f("ix_vendor_profiles_user_id"), "vendor_profiles", ["user_id"], unique=False
    )
    op.create_index(
        op.f("ix_vendor_profiles_company_name"),
        "vendor_profiles",
        ["company_name"],
        unique=False,
    )
    op.create_index(
        op.f("ix_vendor_profiles_business_registration_number"),
        "vendor_profiles",
        ["business_registration_number"],
        unique=False,
    )

    # Create employee_profiles table
    op.create_table(
        "employee_profiles",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("vendor_id", sa.Integer(), nullable=False),
        sa.Column("employee_id", sa.String(length=50), nullable=True),
        sa.Column("full_name", sa.String(length=200), nullable=False),
        sa.Column("department", sa.String(length=100), nullable=True),
        sa.Column("job_title", sa.String(length=100), nullable=True),
        sa.Column("manager_id", sa.Integer(), nullable=True),
        sa.Column("hire_date", sa.Date(), nullable=True),
        sa.Column("work_location", sa.String(length=200), nullable=True),
        sa.Column("wallet_settings", sa.JSON(), nullable=True),
        sa.Column(
            "created_at", sa.DateTime(), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(), server_default=sa.func.now(), nullable=False
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(
            ["vendor_id"], ["vendor_profiles.id"], ondelete="RESTRICT"
        ),
        sa.ForeignKeyConstraint(["manager_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id"),
    )
    op.create_index(
        op.f("ix_employee_profiles_id"), "employee_profiles", ["id"], unique=False
    )
    op.create_index(
        op.f("ix_employee_profiles_user_id"),
        "employee_profiles",
        ["user_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_employee_profiles_vendor_id"),
        "employee_profiles",
        ["vendor_id"],
        unique=False,
    )
    op.create_index(
        "ix_employee_profiles_vendor_employee",
        "employee_profiles",
        ["vendor_id", "employee_id"],
        unique=False,
    )

    # Create user_profiles table
    op.create_table(
        "user_profiles",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("full_name", sa.String(length=200), nullable=False),
        sa.Column("phone_number", sa.String(length=20), nullable=True),
        sa.Column("default_shipping_address_id", sa.Integer(), nullable=True),
        sa.Column("default_billing_address_id", sa.Integer(), nullable=True),
        sa.Column("gift_preferences", sa.JSON(), nullable=True),
        sa.Column("corporate_affiliation", sa.String(length=200), nullable=True),
        sa.Column("loyalty_points", sa.Integer(), nullable=False, server_default="0"),
        sa.Column(
            "created_at", sa.DateTime(), server_default=sa.func.now(), nullable=False
        ),
        sa.Column(
            "updated_at", sa.DateTime(), server_default=sa.func.now(), nullable=False
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("user_id"),
    )
    op.create_index(op.f("ix_user_profiles_id"), "user_profiles", ["id"], unique=False)
    op.create_index(
        op.f("ix_user_profiles_user_id"), "user_profiles", ["user_id"], unique=False
    )


def downgrade() -> None:
    # Drop tables
    op.drop_index(op.f("ix_user_profiles_user_id"), table_name="user_profiles")
    op.drop_index(op.f("ix_user_profiles_id"), table_name="user_profiles")
    op.drop_table("user_profiles")

    op.drop_index(
        "ix_employee_profiles_vendor_employee", table_name="employee_profiles"
    )
    op.drop_index(
        op.f("ix_employee_profiles_vendor_id"), table_name="employee_profiles"
    )
    op.drop_index(op.f("ix_employee_profiles_user_id"), table_name="employee_profiles")
    op.drop_index(op.f("ix_employee_profiles_id"), table_name="employee_profiles")
    op.drop_table("employee_profiles")

    op.drop_index(
        op.f("ix_vendor_profiles_business_registration_number"),
        table_name="vendor_profiles",
    )
    op.drop_index(op.f("ix_vendor_profiles_company_name"), table_name="vendor_profiles")
    op.drop_index(op.f("ix_vendor_profiles_user_id"), table_name="vendor_profiles")
    op.drop_index(op.f("ix_vendor_profiles_id"), table_name="vendor_profiles")
    op.drop_table("vendor_profiles")

    op.drop_index(op.f("ix_admin_profiles_user_id"), table_name="admin_profiles")
    op.drop_index(op.f("ix_admin_profiles_id"), table_name="admin_profiles")
    op.drop_table("admin_profiles")

    # Drop enum
    vendor_tier_enum = postgresql.ENUM(
        "BRONZE", "SILVER", "GOLD", "PLATINUM", name="vendortier"
    )
    vendor_tier_enum.drop(op.get_bind(), checkfirst=True)
