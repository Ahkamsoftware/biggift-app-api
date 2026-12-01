from datetime import datetime
from sqlalchemy import (
    Integer,
    String,
    Text,
    Enum as SAEnum,
    ForeignKey,
    DateTime,
    Index,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func
from app.core.db import Base
from app.enquiries.enums import EnquiryStatus, EnquiryPriority


class Enquiry(Base):
    """
    Represents an enquiry submitted via the "Get In Touch" form.
    """

    __tablename__ = "enquiries"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    vendor_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("vendors.id"), nullable=True, index=True
    )

    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    email: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    phone_number: Mapped[str] = mapped_column(String(20), nullable=False)
    company_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    subject: Mapped[str] = mapped_column(String(255), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)

    status: Mapped[EnquiryStatus] = mapped_column(
        SAEnum(EnquiryStatus, native_enum=False),
        default=EnquiryStatus.NEW,
        nullable=False,
        index=True,
    )
    priority: Mapped[EnquiryPriority] = mapped_column(
        SAEnum(EnquiryPriority, native_enum=False),
        default=EnquiryPriority.MEDIUM,
        nullable=False,
        index=True,
    )

    assigned_to: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=True, index=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False, index=True
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationships
    vendor = relationship("Vendor", backref="public_enquiries")  # Unique backref
    assigned_user = relationship(
        "User", foreign_keys=[assigned_to], backref="assigned_enquiries"
    )
    replies: Mapped[list["EnquiryReply"]] = relationship(
        "EnquiryReply", 
        back_populates="enquiry", 
        cascade="all, delete-orphan",
        lazy="selectin"
    )

    # Indexes
    __table_args__ = (
        Index(
            "ix_enquiries_vendor_status_priority",
            "vendor_id",
            "status",
            "priority",
            "created_at",
        ),
    )

    def __repr__(self) -> str:
        return f"<Enquiry id={self.id} status={self.status} vendor_id={self.vendor_id}>"


class EnquiryReply(Base):
    """
    Represents an admin reply to an enquiry.
    """

    __tablename__ = "enquiry_replies"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    enquiry_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("enquiries.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    admin_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=False, index=True
    )

    subject: Mapped[str] = mapped_column(String(255), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)

    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False, index=True
    )

    # Relationships
    enquiry = relationship("Enquiry", back_populates="replies")
    admin = relationship("User", backref="sent_enquiry_replies")

    def __repr__(self) -> str:
        return f"<EnquiryReply id={self.id} enquiry_id={self.enquiry_id} admin_id={self.admin_id}>"
