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
    Float,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func
from app.core.db import Base
from app.products.enums import (
    ProductStatus,
    ProductVisibility,
    VisibilityType,
    StockReservationStatus,
    StockTransactionType,
)

if TYPE_CHECKING:
    from app.users.models import User
    from app.products.options_models import SubcategoryOption


class Category(Base):
    """
    Top-level product grouping (L1).
    """

    __tablename__ = "categories"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    slug: Mapped[str] = mapped_column(
        String(100), unique=True, nullable=False, index=True
    )
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    display_order: Mapped[int] = mapped_column(Integer, default=0)

    # SEO & Metadata
    seo_metadata: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)

    # Media
    image_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    image_public_id: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now()
    )

    # Relationships
    subcategories: Mapped[List["Subcategory"]] = relationship(
        "Subcategory", back_populates="category", cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return f"<Category id={self.id} name={self.name}>"


class Subcategory(Base):
    """
    Granular child grouping (L2).
    """

    __tablename__ = "subcategories"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    category_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("categories.id"), nullable=False, index=True
    )

    name: Mapped[str] = mapped_column(String(100), nullable=False)
    slug: Mapped[str] = mapped_column(
        String(100), unique=True, nullable=False, index=True
    )
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    display_order: Mapped[int] = mapped_column(Integer, default=0)

    # SEO & Metadata
    seo_metadata: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now()
    )

    # Relationships
    category: Mapped["Category"] = relationship(
        "Category", back_populates="subcategories"
    )
    products: Mapped[List["Product"]] = relationship(
        "Product", back_populates="subcategory"
    )
    subcategory_options: Mapped[List["SubcategoryOption"]] = relationship(
        "SubcategoryOption", back_populates="subcategory", cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return f"<Subcategory id={self.id} name={self.name}>"


class Product(Base):
    """
    Main Product Entity.
    Admin-managed product catalog for the platform.
    """

    __tablename__ = "products"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    created_by_admin_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=True, index=True
    )  # Tracks which admin created the product
    subcategory_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("subcategories.id"), nullable=False, index=True
    )

    name: Mapped[str] = mapped_column(String(255), nullable=False)
    sku: Mapped[str] = mapped_column(
        String(100), unique=True, nullable=False, index=True
    )
    slug: Mapped[str] = mapped_column(
        String(255), unique=True, nullable=False, index=True
    )
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    thumbnail_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)

    # Status & Visibility
    status: Mapped[ProductStatus] = mapped_column(
        SAEnum(ProductStatus), nullable=False, default=ProductStatus.DRAFT, index=True
    )
    visibility: Mapped[VisibilityType] = mapped_column(
        SAEnum(VisibilityType),
        nullable=False,
        default=VisibilityType.PUBLIC,
        index=True,
    )

    # Product Visibility (Multi-Tenant Access Control)
    product_visibility: Mapped[ProductVisibility] = mapped_column(
        SAEnum(ProductVisibility),
        nullable=False,
        default=ProductVisibility.PUBLIC,
        index=True,
        comment="Controls product visibility: PUBLIC (all) or VENDOR (curated only)",
    )

    # Pricing (Base Price)
    base_price: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    compare_price: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(12, 2), nullable=True, comment="Original/compare price before discount"
    )
    offer_price: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(12, 2), nullable=True, comment="Active flash sale price"
    )
    tax_rate: Mapped[Decimal] = mapped_column(
        Numeric(5, 2), default=18.0
    )  # Default GST

    shipping_weight: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(10, 2), nullable=True, comment="Weight of the product for shipping calculations (optional)"
    )

    # Features & Feedback
    is_customizable: Mapped[bool] = mapped_column(Boolean, default=False)
    average_rating: Mapped[Decimal] = mapped_column(
        Numeric(3, 2), default=0.00, server_default="0.00"
    )
    review_count: Mapped[int] = mapped_column(Integer, default=0, server_default="0")

    # SEO
    meta_title: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    meta_description: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now()
    )

    # Wizard Progress
    wizard_completeness: Mapped[dict] = mapped_column(
        JSON,
        default=lambda: {
            "step_1": False,
            "step_2": False,
            "step_3": False,
            "step_4": False,
        },
        nullable=False,
    )

    # Relationships
    subcategory: Mapped["Subcategory"] = relationship(
        "Subcategory", back_populates="products"
    )
    variants: Mapped[List["ProductVariant"]] = relationship(
        "ProductVariant", back_populates="product", cascade="all, delete-orphan"
    )
    images: Mapped[List["ProductImage"]] = relationship(
        "ProductImage", back_populates="product", cascade="all, delete-orphan"
    )
    product_branding_areas: Mapped[List["ProductBrandingArea"]] = relationship(
        "ProductBrandingArea", back_populates="product", cascade="all, delete-orphan"
    )
    reviews: Mapped[List["ProductReview"]] = relationship(
        "ProductReview", back_populates="product", cascade="all, delete-orphan"
    )
    versions: Mapped[List["ProductVersion"]] = relationship(
        "ProductVersion", back_populates="product", cascade="all, delete-orphan"
    )
    branding_areas = relationship(
        "BrandingArea",
        primaryjoin="Product.id == BrandingArea.product_id",
        overlaps="branding_areas",
    )
    specs: Mapped[Optional["ProductSpecs"]] = relationship(
        "ProductSpecs",
        back_populates="product",
        uselist=False,
        cascade="all, delete-orphan",
    )
    curations = relationship(
        "VendorCuration",
        primaryjoin="Product.id == VendorCuration.product_id",
        overlaps="curations",
    )

    @property
    def vendor_ids(self) -> List[int]:
        if hasattr(self, "curations") and self.curations:
            return [c.vendor_id for c in self.curations]
        return []

    @property
    def brand_stores(self) -> List[str]:
        if hasattr(self, "curations") and self.curations:
            return [c.vendor.company_name for c in self.curations if hasattr(c, "vendor") and c.vendor]
        return []

    @property
    def stock(self) -> int:
        """
        Calculate total stock across all product variants.
        Guarded against lazy loading exceptions in async SQLAlchemy.
        """
        try:
            return sum(v.stock for v in self.variants) if (hasattr(self, "variants") and self.variants) else 0
        except Exception:
            return 0

    def _is_loaded(self, attr: str) -> bool:
        from sqlalchemy import inspect as sa_inspect

        return attr not in sa_inspect(self).unloaded

    @property
    def mockup_areas(self) -> List[dict]:
        """Branding areas with what the storefront mockup renderer needs.

        Empty unless product_branding_areas (and reference_image) were eager-loaded.
        """
        from sqlalchemy import inspect as sa_inspect

        if not self._is_loaded("product_branding_areas"):
            return []
        out = []
        for a in self.product_branding_areas or []:
            ref = a.reference_image if "reference_image" not in sa_inspect(a).unloaded else None
            out.append(
                {
                    "id": a.id,
                    "name": a.name,
                    "reference_image_id": a.reference_image_id,
                    "reference_image_url": ref.image_url if ref else None,
                    "reference_image_width": ref.width if ref else None,
                    "reference_image_height": ref.height if ref else None,
                    "x": a.x_coordinate,
                    "y": a.y_coordinate,
                    "width": a.width,
                    "height": a.height,
                    "corners": a.corners,
                    "surface": a.surface,
                    "curvature": a.curvature,
                    "print_method": a.print_method,
                    "customization_price": a.customization_price,
                }
            )
        return out

    @property
    def color_swatches(self) -> List[dict]:
        """Colours offered by the variants, each with an exact hex (when the
        Color option value has one) and the ids of photos tagged to it."""
        if not self._is_loaded("variants"):
            return []
        hex_map = getattr(self, "_color_hex_map", None) or {}
        variant_color: dict = {}
        order: List[str] = []
        for v in self.variants or []:
            color = (v.attributes or {}).get("color") or (v.attributes or {}).get("Color")
            if not color:
                continue
            variant_color[v.id] = color
            if color not in order:
                order.append(color)
        images_by_color: dict = {c: [] for c in order}
        if self._is_loaded("images"):
            for img in sorted(self.images or [], key=lambda i: i.display_order or 0):
                c = variant_color.get(img.color_variant_id)
                if c:
                    images_by_color.setdefault(c, []).append(img.id)
        return [
            {
                "name": c,
                "hex": hex_map.get(c.strip().lower()),
                "image_ids": images_by_color.get(c, []),
            }
            for c in order
        ]

    def __repr__(self) -> str:
        return f"<Product id={self.id} name={self.name} sku={self.sku}>"


class ProductSpecs(Base):
    """
    Technical specifications and metadata for Step 2 of the Wizard.
    """

    __tablename__ = "product_specs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    product_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("products.id"), unique=True, nullable=False, index=True
    )

    material: Mapped[Optional[str]] = mapped_column(String(200))
    dimensions: Mapped[Optional[str]] = mapped_column(String(200))
    weight: Mapped[Optional[str]] = mapped_column(String(100))
    features: Mapped[Optional[list]] = mapped_column(JSON)  # List of strings
    specifications: Mapped[Optional[dict]] = mapped_column(JSON)  # Key-value pairs
    meta_data: Mapped[Optional[dict]] = mapped_column(JSON)

    # Relationships
    product: Mapped["Product"] = relationship("Product", back_populates="specs")

    def __repr__(self) -> str:
        return f"<ProductSpecs product_id={self.product_id}>"


class ProductVariant(Base):
    """
    Product SKU variants (Size, Color, etc.)
    """

    __tablename__ = "product_variants"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    product_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("products.id"), nullable=False, index=True
    )

    sku: Mapped[str] = mapped_column(
        String(100), unique=True, nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)  # e.g., "XL / Blue"

    # Pricing Adjustment
    price_offset: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=0.0)

    # Attributes (Flexible JSON for size/color details)
    attributes: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)

    # Multi-step product fields
    combination_name: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    combination_hash: Mapped[Optional[str]] = mapped_column(
        String(16), nullable=True, index=True
    )
    option_value_ids: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    price: Mapped[Optional[Decimal]] = mapped_column(Numeric(12, 2), nullable=True)
    stock: Mapped[int] = mapped_column(Integer, server_default="0", nullable=False)
    is_available: Mapped[bool] = mapped_column(
        Boolean, server_default="true", nullable=False, index=True
    )

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now()
    )

    # Relationships
    product: Mapped["Product"] = relationship("Product", back_populates="variants")
    stock_record: Mapped["ProductStock"] = relationship(
        "ProductStock",
        back_populates="variant",
        uselist=False,
        cascade="all, delete-orphan",
    )

    def __repr__(self) -> str:
        return f"<ProductVariant id={self.id} sku={self.sku} name={self.name}>"


class ProductStock(Base):
    """
    Inventory tracking for Product Variants.
    """

    __tablename__ = "product_stock"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    variant_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("product_variants.id"),
        unique=True,
        nullable=False,
        index=True,
    )

    quantity: Mapped[int] = mapped_column(Integer, default=0)
    low_stock_threshold: Mapped[int] = mapped_column(Integer, default=10)
    is_managed: Mapped[bool] = mapped_column(Boolean, default=True)

    # Timestamps
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now()
    )

    # Relationships
    variant: Mapped["ProductVariant"] = relationship(
        "ProductVariant", back_populates="stock_record"
    )

    def __repr__(self) -> str:
        return f"<ProductStock variant_id={self.variant_id} quantity={self.quantity}>"


class StockReservation(Base):
    """
    Temporary stock reservations for order processing.

    Prevents overselling by locking stock during checkout/payment.
    Reservations expire after a timeout to release abandoned carts.
    """

    __tablename__ = "stock_reservations"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    variant_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("product_variants.id"), nullable=False, index=True
    )

    # Reservation details
    quantity: Mapped[int] = mapped_column(Integer, nullable=False)
    reserved_by_user_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=True
    )
    order_id: Mapped[Optional[int]] = mapped_column(
        Integer, nullable=True, index=True
    )  # NULL until order is created

    # Expiration
    expires_at: Mapped[datetime] = mapped_column(DateTime, nullable=False, index=True)

    # Status
    status: Mapped[StockReservationStatus] = mapped_column(
        SAEnum(StockReservationStatus),
        default=StockReservationStatus.ACTIVE,
        nullable=False,
        index=True,
    )
    released_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False, index=True
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now()
    )

    # Relationships
    variant: Mapped["ProductVariant"] = relationship("ProductVariant")
    reserved_by: Mapped[Optional["User"]] = relationship(
        "User", foreign_keys=[reserved_by_user_id]
    )

    def __repr__(self) -> str:
        return f"<StockReservation id={self.id} variant_id={self.variant_id} quantity={self.quantity}>"


class CatalogLead(Base):
    """
    Lead capture for catalog downloads.
    Captured when a guest user requests a download.
    """

    __tablename__ = "catalog_leads"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    full_name: Mapped[str] = mapped_column(String(200), nullable=False)
    email: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    company_name: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    phone_number: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)

    # Lead context
    catalog_version: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    source_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )

    def __repr__(self) -> str:
        return f"<CatalogLead email={self.email} name={self.full_name}>"


class UrlRedirect(Base):
    """
    Stores 301 redirects for modified slugs or discontinued products.
    """

    __tablename__ = "url_redirects"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    old_path: Mapped[str] = mapped_column(
        String(500), unique=True, nullable=False, index=True
    )
    new_path: Mapped[str] = mapped_column(String(500), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )

    def __repr__(self) -> str:
        return f"<UrlRedirect id={self.id} old_path={self.old_path}>"


class ProductVersion(Base):
    """
    Product version history tracking.

    Maintains a complete audit trail of all product changes.
    Each version stores a snapshot of the product state at that point in time.
    """

    __tablename__ = "product_versions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    product_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("products.id"), nullable=False, index=True
    )

    # Version tracking
    version: Mapped[int] = mapped_column(Integer, nullable=False)
    snapshot: Mapped[dict] = mapped_column(JSON, nullable=False)

    # Change metadata
    changed_by_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=False
    )
    change_reason: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )

    # Relationships
    product: Mapped["Product"] = relationship("Product", back_populates="versions")
    changed_by: Mapped["User"] = relationship("User", foreign_keys=[changed_by_id])

    def __repr__(self) -> str:
        return f"<ProductVersion id={self.id} product_id={self.product_id} version={self.version}>"


class ProductImage(Base):
    """
    Product images with color variant association.

    Supports multiple images per product, categorized by color variant.
    Allows marking primary images for each variant for better product display.
    """

    __tablename__ = "product_images"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    product_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("products.id"), nullable=False, index=True
    )

    # Image details
    image_url: Mapped[str] = mapped_column(String(500), nullable=False)
    thumbnail_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    public_id: Mapped[Optional[str]] = mapped_column(
        String(500), nullable=True
    )  # Cloudinary public ID
    alt_text: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    display_order: Mapped[int] = mapped_column(Integer, default=0)

    # Image metadata
    file_size: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)  # bytes
    width: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)  # pixels
    height: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)  # pixels

    # Color variant association (NEW)
    color_variant_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("product_variants.id"), nullable=True, index=True
    )
    is_primary_for_variant: Mapped[bool] = mapped_column(
        Boolean, default=False, nullable=False
    )

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now()
    )

    # Relationships
    product: Mapped["Product"] = relationship("Product", back_populates="images")
    color_variant: Mapped[Optional["ProductVariant"]] = relationship(
        "ProductVariant", foreign_keys=[color_variant_id]
    )

    def __repr__(self) -> str:
        return f"<ProductImage id={self.id} product_id={self.product_id}>"


class ProductBrandingArea(Base):
    """
    Product customization branding areas with coordinate-based positioning.

    Defines WHERE customers can add custom branding (logos, text, etc.) on a product.
    Uses reference images with x/y coordinates for precise positioning visualization.

    Used in Step 4 of the admin product creation wizard.
    """

    __tablename__ = "product_branding_areas"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    product_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("products.id"), nullable=False, index=True
    )

    # Area identification
    name: Mapped[str] = mapped_column(
        String(100), nullable=False
    )  # e.g., "Front Print", "Back Logo"

    # Visual reference
    reference_image_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("product_images.id"), nullable=False, index=True
    )

    # Positioning (pixels on reference image)
    x_coordinate: Mapped[int] = mapped_column(Integer, nullable=False)
    y_coordinate: Mapped[int] = mapped_column(Integer, nullable=False)
    width: Mapped[int] = mapped_column(Integer, nullable=False)
    height: Mapped[int] = mapped_column(Integer, nullable=False)

    # Pricing
    customization_price: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False, default=0
    )

    # Mockup rendering (all optional; renderer falls back to the rect)
    # corners: [[x,y] x4] in reference-image px, order TL, TR, BR, BL
    corners: Mapped[Optional[list]] = mapped_column(JSON, nullable=True)
    surface: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)  # flat|cylinder|fabric
    curvature: Mapped[Optional[float]] = mapped_column(Float, nullable=True)  # 0..1
    print_method: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)  # print|embroidery|engrave|emboss

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now()
    )

    # Relationships
    product: Mapped["Product"] = relationship(
        "Product", back_populates="product_branding_areas"
    )
    reference_image: Mapped["ProductImage"] = relationship(
        "ProductImage", foreign_keys=[reference_image_id]
    )

    def __repr__(self) -> str:
        return f"<ProductBrandingArea id={self.id} product_id={self.product_id} name={self.name}>"


class ProductReview(Base):
    """
    Customer reviews and ratings for products.
    """

    __tablename__ = "product_reviews"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    product_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("products.id"), nullable=False, index=True
    )
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=False, index=True
    )

    rating: Mapped[int] = mapped_column(Integer, nullable=False)  # 1-5
    comment: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_published: Mapped[bool] = mapped_column(Boolean, default=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now()
    )

    # Relationships
    product: Mapped["Product"] = relationship("Product", back_populates="reviews")
    user: Mapped["User"] = relationship("User")

    def __repr__(self) -> str:
        return f"<ProductReview id={self.id} product_id={self.product_id} rating={self.rating}>"


class StockLog(Base):
    """
    Inventory Ledger / Transaction Log.
    Maintains a complete history of all stock movements for traceability.
    """

    __tablename__ = "stock_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    variant_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("product_variants.id"), nullable=False, index=True
    )

    transaction_type: Mapped[StockTransactionType] = mapped_column(
        SAEnum(StockTransactionType), nullable=False, index=True
    )

    # Change details
    change_amount: Mapped[int] = mapped_column(
        Integer, nullable=False
    )  # Positive for additions, negative for deductions
    balance_after: Mapped[int] = mapped_column(
        Integer, nullable=False
    )  # Snapshot of quantity after this transaction

    # Context
    reference_id: Mapped[Optional[str]] = mapped_column(
        String(255), nullable=True, index=True
    )  # Order ID, Reservation ID, or Batch ID
    reason: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    performed_by_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=True
    )

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False, index=True
    )

    # Relationships
    variant: Mapped["ProductVariant"] = relationship("ProductVariant")
    performed_by: Mapped[Optional["User"]] = relationship(
        "User", foreign_keys=[performed_by_id]
    )

    def __repr__(self) -> str:
        return f"<StockLog id={self.id} variant_id={self.variant_id} type={self.transaction_type} change={self.change_amount}>"

# Late imports for SQLAlchemy mapper resolution
from app.products.options_models import SubcategoryOption
from app.customizations.models import BrandingArea
from app.users.models import User
