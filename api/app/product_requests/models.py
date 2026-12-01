"""
Product Request Models.
"""

from datetime import datetime
from typing import Optional, List
from sqlalchemy import (
    Integer,
    String,
    Text,
    ForeignKey,
    Enum as SAEnum,
    JSON,
    Numeric,
    DateTime,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func
from app.core.db import Base
from app.product_requests.enums import RequestStatus


class ProductRequest(Base):
    """
    Model for vendor product requests.
    """

    __tablename__ = "product_requests"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # Requester Info
    vendor_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("vendors.id"), nullable=False, index=True
    )
    requester_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=False
    )

    # Product Details
    product_name: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    category_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("categories.id"), nullable=True
    )
    expected_price: Mapped[Optional[float]] = mapped_column(
        Numeric(10, 2), nullable=True
    )
    reference_images: Mapped[Optional[List[str]]] = mapped_column(JSON, nullable=True)

    # Status & Review
    status: Mapped[RequestStatus] = mapped_column(
        SAEnum(RequestStatus, native_enum=False, length=50),
        default=RequestStatus.PENDING,
        nullable=False,
        index=True,
    )
    admin_comments: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Link to created product (if approved)
    created_product_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("products.id"), nullable=True
    )

    # Audit
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now(), nullable=False
    )
    reviewed_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)
    reviewed_by_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=True
    )

    # Relationships
    requester = relationship("User", foreign_keys=[requester_id])
    category = relationship("Category")
    created_product = relationship("Product")
    reviewer = relationship("User", foreign_keys=[reviewed_by_id])

    def __repr__(self) -> str:
        return f"<ProductRequest id={self.id} status={self.status} vendor_id={self.vendor_id}>"
