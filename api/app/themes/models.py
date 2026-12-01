"""
Theme & Kit Domain Models

Core database models for theme and kit management.
Implements strict separation: themes are catalog entities, kits are order entities.
"""

from datetime import datetime
from decimal import Decimal
from typing import Optional, List, TYPE_CHECKING
from sqlalchemy import (
    Integer,
    String,
    Boolean,
    DateTime,
    Numeric,
    Text,
    ForeignKey,
    Enum as SAEnum,
    JSON,
    Index,
    UniqueConstraint,
    CheckConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func
from app.core.db import Base
from app.themes.enums import (
    ThemeStatus,
    ThemeType,
    ThemeVisibility,
    ProductSelectionMode,
    KitStatus,
)

if TYPE_CHECKING:
    from app.products.models import Product
    from app.orders.models import Order
    from app.customizations.models import Customization


class Theme(Base):
    """
    Theme: Curated product grouping (catalog entity).

    Ownership Rules:
    - PLATFORM: vendor_id = NULL, created by admin
    - VENDOR: vendor_id = vendor.id, created by vendor admin
    - CAMPAIGN: vendor_id = NULL, time-bound

    Visibility Rules:
    - PUBLIC: All users (if published)
    - VENDOR_ONLY: Only vendor employees
    - CAMPAIGN_ONLY: Only during campaign dates

    Pricing Rules:
    - Theme price is ALWAYS derived (sum of product prices)
    - Theme-level offers are stored separately
    - No manual price editing allowed

    State Machine:
    DRAFT -> REVIEW -> PUBLISHED -> UNPUBLISHED -> ARCHIVED
    """

    __tablename__ = "themes"

    # Primary Key
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # Ownership
    theme_type: Mapped[ThemeType] = mapped_column(
        SAEnum(ThemeType, native_enum=False, length=50),
        nullable=False,
        index=True,
    )
    vendor_id: Mapped[Optional[int]] = mapped_column(
        Integer,
        ForeignKey("vendors.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )
    created_by_user_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
    )

    # Metadata
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    slug: Mapped[str] = mapped_column(
        String(250),
        nullable=False,
        unique=True,
        index=True,
    )

    # SEO Fields
    meta_description: Mapped[Optional[str]] = mapped_column(String(300), nullable=True)
    meta_keywords: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    og_image_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    og_title: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    og_description: Mapped[Optional[str]] = mapped_column(String(300), nullable=True)
    canonical_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)

    # Lifecycle
    status: Mapped[ThemeStatus] = mapped_column(
        SAEnum(ThemeStatus, native_enum=False, length=50),
        nullable=False,
        default=ThemeStatus.DRAFT,
        index=True,
    )
    visibility: Mapped[ThemeVisibility] = mapped_column(
        SAEnum(ThemeVisibility, native_enum=False, length=50),
        nullable=False,
        default=ThemeVisibility.PUBLIC,
    )

    # Product Selection
    selection_mode: Mapped[ProductSelectionMode] = mapped_column(
        SAEnum(ProductSelectionMode, native_enum=False, length=50),
        nullable=False,
        default=ProductSelectionMode.MANUAL,
    )
    category_id: Mapped[Optional[int]] = mapped_column(
        Integer,
        ForeignKey("categories.id", ondelete="SET NULL"),
        nullable=True,
    )
    subcategory_id: Mapped[Optional[int]] = mapped_column(
        Integer,
        ForeignKey("subcategories.id", ondelete="SET NULL"),
        nullable=True,
    )

    # Campaign Fields
    campaign_start_date: Mapped[Optional[datetime]] = mapped_column(
        DateTime,
        nullable=True,
    )
    campaign_end_date: Mapped[Optional[datetime]] = mapped_column(
        DateTime,
        nullable=True,
    )

    # Display
    thumbnail_image_url: Mapped[Optional[str]] = mapped_column(
        String(500),
        nullable=True,
        comment="Thumbnail image for theme cards (required for publish)",
    )
    banner_image_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    display_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_featured: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    # Features
    key_features: Mapped[Optional[List[str]]] = mapped_column(
        JSON,
        nullable=True,
        comment="List of theme highlights/features for display",
    )

    # Versioning
    version: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    parent_theme_id: Mapped[Optional[int]] = mapped_column(
        Integer,
        ForeignKey("themes.id", ondelete="SET NULL"),
        nullable=True,
    )

    # Wizard Progress Tracking
    wizard_completeness: Mapped[dict] = mapped_column(
        JSON,
        default=lambda: {
            "step_1": False,
            "step_2": False,
            "step_3": False,
        },
        nullable=False,
        comment="Tracks completion of 3-step theme creation workflow",
    )

    # Metadata
    extra_data: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        server_default=func.now(),
        nullable=False,
        index=True,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime,
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )
    published_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)

    # Relationships
    theme_products: Mapped[List["ThemeProduct"]] = relationship(
        "ThemeProduct",
        back_populates="theme",
        cascade="all, delete-orphan",
    )
    theme_versions: Mapped[List["Theme"]] = relationship(
        "Theme",
        foreign_keys=[parent_theme_id],
        remote_side=[id],
    )
    kits: Mapped[List["Kit"]] = relationship(
        "Kit",
        back_populates="theme",
    )
    state_history: Mapped[List["ThemeStateHistory"]] = relationship(
        "ThemeStateHistory",
        back_populates="theme",
        cascade="all, delete-orphan",
    )

    __table_args__ = (
        # Ensure vendor themes have vendor_id
        CheckConstraint(
            "(theme_type = 'VENDOR' AND vendor_id IS NOT NULL) OR (theme_type != 'VENDOR')",
            name="ck_vendor_theme_has_vendor",
        ),
        # Ensure platform/campaign themes have no vendor_id
        CheckConstraint(
            "(theme_type IN ('PLATFORM', 'CAMPAIGN') AND vendor_id IS NULL) OR (theme_type = 'VENDOR')",
            name="ck_platform_theme_no_vendor",
        ),
        # Ensure campaign themes have dates
        CheckConstraint(
            "(theme_type = 'CAMPAIGN' AND campaign_start_date IS NOT NULL AND campaign_end_date IS NOT NULL) OR (theme_type != 'CAMPAIGN')",
            name="ck_campaign_has_dates",
        ),
        # Indexes
        Index("ix_themes_vendor_status", "vendor_id", "status"),
        Index("ix_themes_type_status", "theme_type", "status"),
        Index("ix_themes_campaign_dates", "campaign_start_date", "campaign_end_date"),
        Index("ix_themes_featured", "is_featured", "display_order"),
    )

    def __repr__(self):
        return f"<Theme(id={self.id}, title='{self.title}', type={self.theme_type}, status={self.status})>"


class ThemeProduct(Base):
    """
    Product-to-Theme mapping.

    Rules:
    - A product can appear at most once per theme
    - Products are referenced by ID (no data duplication)
    - Product must be PUBLISHED to be included
    - Vendor themes can only include vendor's products
    """

    __tablename__ = "theme_products"

    # Primary Key
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # Foreign Keys
    theme_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("themes.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    product_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("products.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Display
    display_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_excluded: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False,
        comment="For HYBRID mode: manually exclude category product",
    )

    # Metadata
    added_by_user_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
    )
    added_at: Mapped[datetime] = mapped_column(
        DateTime,
        server_default=func.now(),
        nullable=False,
    )

    # Relationships
    theme: Mapped["Theme"] = relationship("Theme", back_populates="theme_products")
    product: Mapped["Product"] = relationship("Product")

    __table_args__ = (
        # Unique constraint: product can appear once per theme
        UniqueConstraint("theme_id", "product_id", name="uq_theme_product"),
        Index("ix_theme_products_theme_order", "theme_id", "display_order"),
    )

    def __repr__(self):
        return f"<ThemeProduct(theme_id={self.theme_id}, product_id={self.product_id})>"


class ThemeStateHistory(Base):
    """
    Immutable audit trail of theme state transitions.

    Every state change MUST create a history record.
    """

    __tablename__ = "theme_state_history"

    # Primary Key
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # Foreign Key
    theme_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("themes.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # State Transition
    from_status: Mapped[Optional[ThemeStatus]] = mapped_column(
        SAEnum(ThemeStatus, native_enum=False, length=50),
        nullable=True,  # NULL for initial creation
    )
    to_status: Mapped[ThemeStatus] = mapped_column(
        SAEnum(ThemeStatus, native_enum=False, length=50),
        nullable=False,
    )

    # Audit
    changed_by_user_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
    )
    reason: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    audit_metadata: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)

    # Timestamp
    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        server_default=func.now(),
        nullable=False,
        index=True,
    )

    # Relationships
    theme: Mapped["Theme"] = relationship("Theme", back_populates="state_history")

    __table_args__ = (
        Index("ix_theme_state_history_theme_created", "theme_id", "created_at"),
    )

    def __repr__(self):
        return f"<ThemeStateHistory(theme_id={self.theme_id}, {self.from_status} -> {self.to_status})>"


class Kit(Base):
    """
    Kit: Order-time snapshot of a theme (transactional entity).

    Rules:
    - Created when theme is added to cart/order
    - Immutable after creation (price freeze)
    - Snapshots product prices at order time
    - Tracks customization approvals per product
    - One rejected customization = entire kit rejected

    Lifecycle:
    PENDING -> CUSTOMIZATION_PENDING -> CUSTOMIZATION_APPROVED -> READY_FOR_FULFILLMENT -> FULFILLED
                                     -> CUSTOMIZATION_REJECTED -> CANCELLED
    """

    __tablename__ = "kits"

    # Primary Key
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # Foreign Keys
    order_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("orders.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    theme_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("themes.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    theme_version: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        comment="Theme version at order time",
    )

    # Snapshot Data (immutable)
    theme_title: Mapped[str] = mapped_column(
        String(200),
        nullable=False,
        comment="Theme title at order time",
    )
    theme_description: Mapped[str] = mapped_column(
        Text,
        nullable=False,
        comment="Theme description at order time",
    )

    # Pricing (frozen at order time)
    subtotal: Mapped[Decimal] = mapped_column(
        Numeric(10, 2),
        nullable=False,
        comment="Sum of product prices",
    )
    theme_discount: Mapped[Decimal] = mapped_column(
        Numeric(10, 2),
        default=Decimal("0.00"),
        nullable=False,
        comment="Theme-level discount applied",
    )
    tax_amount: Mapped[Decimal] = mapped_column(
        Numeric(10, 2),
        default=Decimal("0.00"),
        nullable=False,
        comment="Total tax (sum of product taxes)",
    )
    total: Mapped[Decimal] = mapped_column(
        Numeric(10, 2),
        nullable=False,
        comment="Final total (subtotal - discount + tax)",
    )

    # Lifecycle
    status: Mapped[KitStatus] = mapped_column(
        SAEnum(KitStatus, native_enum=False, length=50),
        nullable=False,
        default=KitStatus.PENDING,
        index=True,
    )

    # Customization Tracking
    requires_customization: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False,
    )
    customization_approved_count: Mapped[int] = mapped_column(
        Integer,
        default=0,
        nullable=False,
    )
    customization_rejected_count: Mapped[int] = mapped_column(
        Integer,
        default=0,
        nullable=False,
    )

    # Metadata
    extra_data: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        server_default=func.now(),
        nullable=False,
        index=True,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime,
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    # Relationships
    order: Mapped["Order"] = relationship("Order", back_populates="kits")
    theme: Mapped["Theme"] = relationship("Theme", back_populates="kits")
    kit_items: Mapped[List["KitItem"]] = relationship(
        "KitItem",
        back_populates="kit",
        cascade="all, delete-orphan",
    )

    __table_args__ = (
        Index("ix_kits_order_status", "order_id", "status"),
        Index("ix_kits_theme_created", "theme_id", "created_at"),
    )

    def __repr__(self):
        return f"<Kit(id={self.id}, order_id={self.order_id}, theme_id={self.theme_id}, status={self.status})>"


class KitItem(Base):
    """
    Individual product in a kit.

    Rules:
    - Snapshots product data at order time
    - Immutable after creation
    - Tracks customization approval per product
    - Links to customization records
    """

    __tablename__ = "kit_items"

    # Primary Key
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # Foreign Keys
    kit_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("kits.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    product_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("products.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    variant_id: Mapped[Optional[int]] = mapped_column(
        Integer,
        ForeignKey("product_variants.id", ondelete="RESTRICT"),
        nullable=True,
    )

    # Snapshot Data (immutable)
    product_name: Mapped[str] = mapped_column(
        String(200),
        nullable=False,
        comment="Product name at order time",
    )
    product_sku: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    variant_name: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)

    # Pricing (frozen at order time)
    unit_price: Mapped[Decimal] = mapped_column(
        Numeric(10, 2),
        nullable=False,
        comment="Product price at order time",
    )
    tax_rate: Mapped[Decimal] = mapped_column(
        Numeric(5, 2),
        default=Decimal("0.00"),
        nullable=False,
        comment="GST rate at order time",
    )
    tax_amount: Mapped[Decimal] = mapped_column(
        Numeric(10, 2),
        default=Decimal("0.00"),
        nullable=False,
    )
    total: Mapped[Decimal] = mapped_column(
        Numeric(10, 2),
        nullable=False,
        comment="unit_price + tax_amount",
    )

    # Customization
    requires_customization: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False,
    )
    customization_id: Mapped[Optional[int]] = mapped_column(
        Integer,
        ForeignKey("customizations.id", ondelete="SET NULL"),
        nullable=True,
    )
    customization_status: Mapped[Optional[str]] = mapped_column(
        String(50),
        nullable=True,
        comment="Cached customization approval status",
    )

    # Display
    display_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    # Metadata
    extra_data: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)

    # Timestamp
    created_at: Mapped[datetime] = mapped_column(
        DateTime,
        server_default=func.now(),
        nullable=False,
    )

    # Relationships
    kit: Mapped["Kit"] = relationship("Kit", back_populates="kit_items")
    product: Mapped["Product"] = relationship("Product")
    customization: Mapped[Optional["Customization"]] = relationship("Customization")

    __table_args__ = (
        Index("ix_kit_items_kit_order", "kit_id", "display_order"),
        Index("ix_kit_items_customization", "customization_id"),
    )

    def __repr__(self):
        return f"<KitItem(id={self.id}, kit_id={self.kit_id}, product_id={self.product_id})>"


# Late imports for SQLAlchemy mapper resolution
from app.products.models import Product
from app.customizations.models import Customization
from app.orders.models import Order
