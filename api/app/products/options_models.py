"""
Product Options Models

Provides dynamic, subcategory-specific product options system.
Enables admin to configure allowed attributes (Size, Color, Material)
per subcategory, ensuring vendor submissions are validated.
"""

from datetime import datetime
from typing import List, Optional, TYPE_CHECKING

if TYPE_CHECKING:
    from app.products.models import Subcategory
from sqlalchemy import (
    Integer,
    String,
    Boolean,
    DateTime,
    ForeignKey,
    UniqueConstraint,
    Index,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func
from app.core.db import Base


class ProductOption(Base):
    """
    Represents a configurable product attribute type (e.g., Size, Color, Material).

    Admin creates these globally, then attaches them to specific subcategories
    via SubcategoryOption relationship.

    Example options:
    - Size (values: S, M, L, XL)
    - Color (values: Red, Blue, Green)
    - Material (values: Cotton, Polyester, Silk)
    """

    __tablename__ = "product_options"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(
        String(100), unique=True, nullable=False, index=True
    )  # e.g., "Size", "Color", "Material"
    display_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationships
    values: Mapped[List["ProductOptionValue"]] = relationship(
        "ProductOptionValue",
        back_populates="option",
        cascade="all, delete-orphan",
        order_by="ProductOptionValue.display_order",
    )
    subcategory_options: Mapped[List["SubcategoryOption"]] = relationship(
        "SubcategoryOption", back_populates="option", cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return f"<ProductOption id={self.id} name={self.name}>"


class ProductOptionValue(Base):
    """
    Represents a specific value for a ProductOption.

    Examples:
    - For "Size" option: S, M, L, XL, 2XL
    - For "Color" option: Red, Blue, Green, Black, White
    - For "Material" option: Cotton, Polyester, Leather

    Vendors can only select from these pre-defined values.
    """

    __tablename__ = "product_option_values"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    option_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("product_options.id"), nullable=False, index=True
    )
    value: Mapped[str] = mapped_column(String(100), nullable=False)
    display_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    # Exact swatch colour (e.g. "#1F2A44") for colour options; null for others
    hex_code: Mapped[Optional[str]] = mapped_column(String(9), nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )

    # Relationships
    option: Mapped["ProductOption"] = relationship(
        "ProductOption", back_populates="values"
    )

    # Unique constraint: same value cannot exist twice for same option
    __table_args__ = (
        UniqueConstraint("option_id", "value", name="uq_option_value"),
        Index("ix_option_values_option_id_value", "option_id", "value"),
    )

    def __repr__(self) -> str:
        return f"<ProductOptionValue id={self.id} option_id={self.option_id} value={self.value}>"


class SubcategoryOption(Base):
    """
    Links ProductOptions to Subcategories with configuration.

    Defines which options are available for products in a specific subcategory,
    whether they're required, and their display order.

    Example:
    - T-Shirts subcategory requires "Size" and "Color"
    - Laptops subcategory requires "RAM" and "Storage"
    - Notebooks subcategory requires "Pages" but not "Color"
    """

    __tablename__ = "subcategory_options"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    subcategory_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("subcategories.id"), nullable=False, index=True
    )
    option_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("product_options.id"), nullable=False, index=True
    )
    is_required: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    display_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )

    # Relationships
    subcategory: Mapped["Subcategory"] = relationship(
        "Subcategory", back_populates="subcategory_options"
    )
    option: Mapped["ProductOption"] = relationship(
        "ProductOption", back_populates="subcategory_options"
    )

    # Unique constraint: same option cannot be added twice to same subcategory
    __table_args__ = (
        UniqueConstraint("subcategory_id", "option_id", name="uq_subcategory_option"),
        Index(
            "ix_subcategory_options_subcategory_option", "subcategory_id", "option_id"
        ),
    )

    def __repr__(self) -> str:
        return f"<SubcategoryOption subcategory_id={self.subcategory_id} option_id={self.option_id}>"
