"""add_customization_enum_types

Revision ID: c01e1b9760d4
Revises: 17a1a605a43a
Create Date: 2026-02-16 13:35:44.355654

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'c01e1b9760d4'
down_revision: Union[str, Sequence[str], None] = '17a1a605a43a'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    # Create BrandingContentType enum type (distinct from CMS ContentType)
    brandingcontenttype_enum = sa.Enum(
        'LOGO', 'TEXT', 'BOTH', 'NONE',
        name='brandingcontenttype',
        create_type=True
    )
    brandingcontenttype_enum.create(op.get_bind(), checkfirst=True)
    
    # Create BrandingPriceImpactType enum type
    brandingpriceimpacttype_enum = sa.Enum(
        'FIXED', 'PERCENTAGE', 'FREE', 'TIERED',
        name='brandingpriceimpacttype',
        create_type=True
    )
    brandingpriceimpacttype_enum.create(op.get_bind(), checkfirst=True)
    
    # Drop default values first (if any)
    op.alter_column('branding_areas', 'allowed_content_type', server_default=None)
    op.alter_column('branding_areas', 'price_impact_type', server_default=None)
    
    # Alter columns to use new enum types
    op.execute("ALTER TABLE branding_areas ALTER COLUMN allowed_content_type TYPE brandingcontenttype USING allowed_content_type::text::brandingcontenttype")
    op.execute("ALTER TABLE branding_areas ALTER COLUMN price_impact_type TYPE brandingpriceimpacttype USING price_impact_type::text::brandingpriceimpacttype")


def downgrade() -> None:
    """Downgrade schema."""
    # Drop defaults if any
    op.alter_column('branding_areas', 'allowed_content_type', server_default=None)
    op.alter_column('branding_areas', 'price_impact_type', server_default=None)
    
    # Alter columns back to VARCHAR
    op.execute("ALTER TABLE branding_areas ALTER COLUMN allowed_content_type TYPE VARCHAR(50)")
    op.execute("ALTER TABLE branding_areas ALTER COLUMN price_impact_type TYPE VARCHAR(50)")
    
    # Drop enum types
    sa.Enum(name='brandingcontenttype').drop(op.get_bind(), checkfirst=True)
    sa.Enum(name='brandingpriceimpacttype').drop(op.get_bind(), checkfirst=True)
