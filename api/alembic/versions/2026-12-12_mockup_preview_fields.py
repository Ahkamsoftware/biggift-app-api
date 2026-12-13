"""mockup preview fields: branding-area surface/perspective, colour hex

Branding areas gain the data the storefront mockup renderer needs to warp
artwork onto a product photo (four corners, surface type, curvature, print
method). Colour option values gain an exact hex so tints match the swatch.
All columns are nullable, so existing rows keep working.

Revision ID: mockup_preview_2026_12
Revises: sync_enum_values_2026_12
Create Date: 2026-12-12 10:00:00

"""
from alembic import op
import sqlalchemy as sa


revision = "mockup_preview_2026_12"
down_revision = "sync_enum_values_2026_12"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("product_branding_areas", sa.Column("corners", sa.JSON(), nullable=True))
    op.add_column("product_branding_areas", sa.Column("surface", sa.String(20), nullable=True))
    op.add_column("product_branding_areas", sa.Column("curvature", sa.Float(), nullable=True))
    op.add_column("product_branding_areas", sa.Column("print_method", sa.String(20), nullable=True))
    op.add_column("product_option_values", sa.Column("hex_code", sa.String(9), nullable=True))


def downgrade() -> None:
    op.drop_column("product_option_values", "hex_code")
    op.drop_column("product_branding_areas", "print_method")
    op.drop_column("product_branding_areas", "curvature")
    op.drop_column("product_branding_areas", "surface")
    op.drop_column("product_branding_areas", "corners")
