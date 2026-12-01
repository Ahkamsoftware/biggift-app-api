from datetime import datetime
from typing import Optional, List, TYPE_CHECKING
from sqlalchemy import (
    Integer,
    String,
    Boolean,
    DateTime,
    Text,
    ForeignKey,
    Enum as SAEnum,
    Table,
    Column,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func
from app.core.db import Base
from app.catalogue.enums import CatalogueStatus

if TYPE_CHECKING:
    from app.themes.models import Theme


# Association table for Catalogue <-> Theme (Many-to-Many)
catalogue_themes = Table(
    "catalogue_themes",
    Base.metadata,
    Column("catalogue_id", Integer, ForeignKey("catalogues.id", ondelete="CASCADE"), primary_key=True),
    Column("theme_id", Integer, ForeignKey("themes.id", ondelete="CASCADE"), primary_key=True),
)

class CatalogueCategory(Base):
    """
    Catalogue Category Model
    ========================
    Categories specifically for Catalogues (e.g., 'Corporate Gifts', 'Promotional Items').
    """
    __tablename__ = "catalogue_categories"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(100), unique=True, index=True, nullable=False)
    slug: Mapped[str] = mapped_column(String(100), unique=True, index=True, nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), onupdate=func.now())

    catalogues: Mapped[List["Catalogue"]] = relationship("Catalogue", back_populates="category")

    def __repr__(self) -> str:
        return f"<CatalogueCategory id={self.id} name={self.name}>"

class Catalogue(Base):
    """
    Digital Catalogue Model
    ======================
    
    Represents a curated digital brochure / PDF catalogue.
    - Linked to a primary CatalogueCategory (Many-to-One)
    - Linked to multiple Themes (Many-to-Many)
    """

    __tablename__ = "catalogues"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    
    # Basic Info
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    slug: Mapped[str] = mapped_column(String(200), unique=True, index=True, nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    
    # Stats / Counters (from UI)
    product_count: Mapped[int] = mapped_column(Integer, default=0)
    price_range: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    pages: Mapped[int] = mapped_column(Integer, default=0)
    
    # Status / Workflow
    status: Mapped[CatalogueStatus] = mapped_column(
        SAEnum(CatalogueStatus, native_enum=False, length=50),
        default=CatalogueStatus.DRAFT,
        index=True
    )
    is_featured: Mapped[bool] = mapped_column(Boolean, default=False, index=True)
    published_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    downloads: Mapped[int] = mapped_column(Integer, default=0, index=True)
    is_deleted: Mapped[bool] = mapped_column(Boolean, default=False, index=True)
    deleted_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    
    # Metadata / SEO
    meta_description: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    
    # Files
    file_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    file_public_id: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    thumbnail_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    thumbnail_public_id: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)

    # Relationships
    category_id: Mapped[int] = mapped_column(Integer, ForeignKey("catalogue_categories.id"), nullable=False, index=True)
    
    category: Mapped["CatalogueCategory"] = relationship("CatalogueCategory", back_populates="catalogues")
    themes: Mapped[List["Theme"]] = relationship(
        "Theme", 
        secondary=catalogue_themes,
        backref="catalogues"
    )

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), onupdate=func.now())

    def __repr__(self) -> str:
        return f"<Catalogue id={self.id} title={self.title}>"
