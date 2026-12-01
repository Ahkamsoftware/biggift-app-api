"""
Order Dispute Models

Database models for handling order disputes, evidence, and audit logs.
"""

from datetime import datetime
from typing import Optional, List, TYPE_CHECKING

if TYPE_CHECKING:
    from app.orders.models import Order
from sqlalchemy import (
    Integer,
    String,
    Text,
    ForeignKey,
    Enum as SAEnum,
    JSON,
    DateTime,
    Boolean,
    Numeric,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func
from app.core.db import Base
from app.disputes.enums import DisputeCategory, DisputeStatus, DisputeResolution


class OrderDispute(Base):
    """
    Main dispute entity linking an Order to a User complaint.
    """

    __tablename__ = "order_disputes"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    # IDs for linking
    case_id: Mapped[str] = mapped_column(
        String(50), unique=True, index=True, nullable=False
    )  # Human readable e.g. DSP-2026-X
    order_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("orders.id"), nullable=False, index=True
    )
    order_item_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("order_items.id"), nullable=True
    )  # Specific item
    created_by_user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=False, index=True
    )

    # Classification
    category: Mapped[DisputeCategory] = mapped_column(
        SAEnum(DisputeCategory), nullable=False, index=True
    )
    description: Mapped[str] = mapped_column(Text, nullable=False)

    # State
    status: Mapped[DisputeStatus] = mapped_column(
        SAEnum(DisputeStatus), nullable=False, default=DisputeStatus.OPEN, index=True
    )

    # Resolution
    resolution: Mapped[Optional[DisputeResolution]] = mapped_column(
        SAEnum(DisputeResolution), nullable=True
    )
    resolution_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    refund_amount: Mapped[Optional[float]] = mapped_column(
        Numeric(12, 2), nullable=True
    )
    # Note: Order model uses Numeric(12, 2). Let's align.

    # Tracking
    assigned_to_user_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=True
    )

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now()
    )
    resolved_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)

    # Relationships
    order: Mapped["Order"] = relationship("Order", back_populates="disputes")
    evidence: Mapped[List["DisputeEvidence"]] = relationship(
        "DisputeEvidence", back_populates="dispute", cascade="all, delete-orphan"
    )
    events: Mapped[List["DisputeEvent"]] = relationship(
        "DisputeEvent", back_populates="dispute", cascade="all, delete-orphan"
    )

    def __repr__(self) -> str:
        return f"<OrderDispute {self.case_id} status={self.status}>"


class DisputeEvidence(Base):
    """
    Evidence (Images/Videos) uploaded for a dispute.
    """

    __tablename__ = "dispute_evidence"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    dispute_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("order_disputes.id"), nullable=False, index=True
    )

    uploaded_by_user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=False
    )

    file_url: Mapped[str] = mapped_column(String(500), nullable=False)
    file_type: Mapped[str] = mapped_column(String(50), nullable=True)  # MIME type
    description: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)

    video_metadata: Mapped[Optional[dict]] = mapped_column(
        JSON, nullable=True
    )  # Duration, etc.

    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )

    dispute: Mapped["OrderDispute"] = relationship(
        "OrderDispute", back_populates="evidence"
    )


class DisputeEvent(Base):
    """
    Audit log for dispute lifecycle (Comments, Status Changes).
    """

    __tablename__ = "dispute_events"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    dispute_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("order_disputes.id"), nullable=False, index=True
    )

    actor_user_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=True
    )  # System = NULL

    event_type: Mapped[str] = mapped_column(
        String(50), nullable=False
    )  # STATUS_CHANGE, COMMENT, EVIDENCE_ADDED
    previous_status: Mapped[Optional[DisputeStatus]] = mapped_column(
        SAEnum(DisputeStatus), nullable=True
    )
    new_status: Mapped[Optional[DisputeStatus]] = mapped_column(
        SAEnum(DisputeStatus), nullable=True
    )

    comment: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )

    dispute: Mapped["OrderDispute"] = relationship(
        "OrderDispute", back_populates="events"
    )
