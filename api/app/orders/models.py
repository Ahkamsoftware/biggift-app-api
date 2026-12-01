"""
Order System Models

Core database models for order management system.
Implements strict state machine, tenant isolation, and audit trails.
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
)
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func
from app.core.db import Base
from app.utils.currency import format_currency
from app.orders.enums import (
    OrderStatus,
    PaymentMethod,
    PaymentStatus,
    CustomizationApprovalStatus,
    DeliveryStatus,
    RefundReason,
)

if TYPE_CHECKING:
    from app.themes.models import Kit
    from app.disputes.models import OrderDispute
    from app.products.models import Product


class Order(Base):
    """
    Core order entity.

    Ownership Rules:
    - NORMAL_USER: user_id = user.id, vendor_id = NULL
    - VENDOR_EMPLOYEE: user_id = user.id, vendor_id = vendor.id

    State Machine:
    - Status transitions are controlled by OrderStateMachine service
    - Direct status updates are FORBIDDEN

    Tenant Isolation:
    - vendor_id is immutable after creation
    - Query filters MUST include vendor_id for vendor users
    """

    __tablename__ = "orders"

    # Primary identity
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    order_number: Mapped[str] = mapped_column(
        String(50), unique=True, index=True, nullable=False
    )  # Human-readable order ID (e.g., "ORD-2026-00001")

    # Ownership (IMMUTABLE)
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=False, index=True
    )
    vendor_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("vendors.id"), nullable=True, index=True
    )  # NULL for NORMAL_USER, vendor.id for VENDOR_EMPLOYEE

    # State machine
    status: Mapped[OrderStatus] = mapped_column(
        SAEnum(OrderStatus), nullable=False, default=OrderStatus.DRAFT, index=True
    )

    # Payment information
    payment_method: Mapped[PaymentMethod] = mapped_column(
        SAEnum(PaymentMethod), nullable=False
    )
    payment_status: Mapped[PaymentStatus] = mapped_column(
        SAEnum(PaymentStatus), nullable=False, default=PaymentStatus.PENDING
    )

    # Razorpay Specific Identifiers (For fast lookups and audit)
    razorpay_order_id: Mapped[Optional[str]] = mapped_column(
        String(100), unique=True, index=True, nullable=True
    )
    razorpay_payment_id: Mapped[Optional[str]] = mapped_column(
        String(100), unique=True, index=True, nullable=True
    )

    # Financial details (stored in paise/smallest currency unit)
    currency: Mapped[str] = mapped_column(String(3), nullable=False, default="INR")
    subtotal_amount: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False, default=0
    )  # Sum of order items
    tax_amount: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False, default=0
    )
    shipping_amount: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False, default=0
    )
    discount_amount: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False, default=0
    )
    total_amount: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False, default=0
    )  # Final amount paid

    # Customization workflow
    has_customization: Mapped[bool] = mapped_column(Boolean, default=False)
    customization_approval_status: Mapped[CustomizationApprovalStatus] = mapped_column(
        SAEnum(CustomizationApprovalStatus),
        nullable=False,
        default=CustomizationApprovalStatus.NOT_REQUIRED,
    )
    customization_approved_by_user_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=True
    )
    customization_approved_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime, nullable=True
    )
    customization_rejection_reason: Mapped[Optional[str]] = mapped_column(
        Text, nullable=True
    )

    # Delivery information
    delivery_status: Mapped[DeliveryStatus] = mapped_column(
        SAEnum(DeliveryStatus), nullable=False, default=DeliveryStatus.NOT_DISPATCHED
    )
    courier_name: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    tracking_number: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    tracking_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    expected_delivery_date: Mapped[Optional[datetime]] = mapped_column(
        DateTime, nullable=True
    )
    actual_delivery_date: Mapped[Optional[datetime]] = mapped_column(
        DateTime, nullable=True
    )
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)

    # Shipping address (denormalized for immutability)
    shipping_address_line1: Mapped[str] = mapped_column(String(255), nullable=False)
    shipping_address_line2: Mapped[Optional[str]] = mapped_column(
        String(255), nullable=True
    )
    shipping_city: Mapped[str] = mapped_column(String(100), nullable=False)
    shipping_state: Mapped[str] = mapped_column(String(100), nullable=False)
    shipping_pincode: Mapped[str] = mapped_column(String(20), nullable=False)
    shipping_country: Mapped[str] = mapped_column(
        String(100), nullable=False, default="India"
    )
    shipping_phone: Mapped[str] = mapped_column(String(20), nullable=False)

    # Refund information
    is_refunded: Mapped[bool] = mapped_column(Boolean, default=False)
    refund_amount: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False, default=0
    )
    refund_reason: Mapped[Optional[RefundReason]] = mapped_column(
        SAEnum(RefundReason), nullable=True
    )
    refunded_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)

    # Metadata
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    extra_data: Mapped[Optional[dict]] = mapped_column(
        JSON, nullable=True
    )  # Flexible storage for additional data

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now()
    )

    # UI / Formatted properties
    @property
    def formatted_subtotal(self) -> str:
        return format_currency(self.subtotal_amount, self.currency)

    @property
    def formatted_tax(self) -> str:
        return format_currency(self.tax_amount, self.currency)

    @property
    def formatted_shipping(self) -> str:
        return format_currency(self.shipping_amount, self.currency)
    
    @property
    def formatted_discount(self) -> str:
        return format_currency(self.discount_amount, self.currency)

    @property
    def formatted_total(self) -> str:
        return format_currency(self.total_amount, self.currency)

    @property
    def item_count(self) -> int:
        try:
            return len(self.items)
        except Exception:
            # Fallback if items are not loaded
            return 0

    # Relationships
    # user = relationship("User", foreign_keys=[user_id])
    # vendor = relationship("Vendor", foreign_keys=[vendor_id])
    items: Mapped[List["OrderItem"]] = relationship(
        "OrderItem", back_populates="order", cascade="all, delete-orphan"
    )
    refunds: Mapped[List["OrderPaymentRefund"]] = relationship(
        "OrderPaymentRefund", back_populates="order"
    )
    lifecycle_history: Mapped[List["OrderStateHistory"]] = relationship(
        "OrderStateHistory", back_populates="order", cascade="all, delete-orphan"
    )
    return_requests: Mapped[List["OrderReturnRequest"]] = relationship(
        "OrderReturnRequest", back_populates="order", cascade="all, delete-orphan"
    )
    kits: Mapped[List["Kit"]] = relationship(
        "Kit", back_populates="order", cascade="all, delete-orphan"
    )
    disputes: Mapped[List["OrderDispute"]] = relationship(
        "OrderDispute", back_populates="order"
    )

    __table_args__ = (
        # Existing indexes
        Index("ix_orders_vendor_status", "vendor_id", "status"),
        Index("ix_orders_user_status", "user_id", "status"),
        Index("ix_orders_created_at", "created_at"),
        # NEW: Performance indexes for common queries
        Index("ix_orders_payment_status_created", "payment_status", "created_at"),
        Index("ix_orders_delivery_status", "delivery_status", "created_at"),
        Index("ix_orders_user_created", "user_id", "created_at"),
        Index("ix_orders_vendor_created", "vendor_id", "created_at"),
    )

    def __repr__(self) -> str:
        return f"<Order id={self.id} order_number={self.order_number} status={self.status}>"


class OrderItem(Base):
    """
    Individual line items in an order.

    Immutable after order is PAYMENT_CONFIRMED.
    """

    __tablename__ = "order_items"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    order_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("orders.id"), nullable=False, index=True
    )

    # Product information (denormalized for immutability)
    product_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("products.id"), nullable=False, index=True
    )
    product_name: Mapped[str] = mapped_column(
        String(255), nullable=False
    )  # Snapshot at order time
    product_sku: Mapped[str] = mapped_column(String(100), nullable=False)
    product_thumbnail_url: Mapped[Optional[str]] = mapped_column(
        String(500), nullable=True
    )

    # Variant information (NEW: for variant support)
    variant_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("product_variants.id"), nullable=True, index=True
    )  # NULL for non-variant products
    variant_attributes: Mapped[Optional[dict]] = mapped_column(
        JSON, nullable=True
    )  # Snapshot: {"color": "Blue", "size": "Large"}

    # Pricing (at order time)
    currency: Mapped[str] = mapped_column(String(3), nullable=False, default="INR")
    quantity: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    unit_price: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    total_price: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False
    )  # quantity * unit_price
    tax_rate: Mapped[Decimal] = mapped_column(
        Numeric(5, 2), nullable=False, default=18.0
    )  # Snapshot: GST rate at order time

    # Customization flag
    is_customizable: Mapped[bool] = mapped_column(Boolean, default=False)

    # Metadata
    extra_data: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )

    # Relationships
    order: Mapped["Order"] = relationship("Order", back_populates="items")
    product: Mapped["Product"] = relationship("Product")

    # UI / Formatted properties
    @property
    def formatted_unit_price(self) -> str:
        return format_currency(self.unit_price, self.currency)

    @property
    def formatted_total_price(self) -> str:
        return format_currency(self.total_price, self.currency)

    def __repr__(self) -> str:
        return f"<OrderItem id={self.id} order_id={self.order_id} product_name={self.product_name}>"


# OrderCustomization model has been REMOVED
# Customization is now handled by the unified app.customizations.models.Customization model
# This ensures a single source of truth for all customization workflows


class OrderStateHistory(Base):
    """
    Immutable audit trail of order state transitions.

    Every state change MUST create a history record.
    History records CANNOT be edited or deleted.
    """

    __tablename__ = "order_state_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    order_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("orders.id"), nullable=False, index=True
    )

    # State transition
    from_status: Mapped[Optional[OrderStatus]] = mapped_column(
        SAEnum(OrderStatus), nullable=True
    )  # NULL for initial state
    to_status: Mapped[OrderStatus] = mapped_column(SAEnum(OrderStatus), nullable=False)

    # Actor information
    changed_by_user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=False
    )

    # Audit details
    reason: Mapped[Optional[str]] = mapped_column(
        Text, nullable=True
    )  # Why the transition happened
    extra_data: Mapped[Optional[dict]] = mapped_column(
        JSON, nullable=True
    )  # Additional context

    # Timestamp
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False, index=True
    )

    # Relationships
    order: Mapped["Order"] = relationship("Order", back_populates="lifecycle_history")
    # changed_by = relationship("User")

    __table_args__ = (
        Index("ix_order_state_history_order_created", "order_id", "created_at"),
    )

    def __repr__(self) -> str:
        return f"<OrderStateHistory order_id={self.order_id} {self.from_status} -> {self.to_status}>"


class OrderDeliveryExtension(Base):
    """
    Delivery date extension requests and approvals.

    Tracks when and why delivery dates are extended.
    """

    __tablename__ = "order_delivery_extensions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    order_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("orders.id"), nullable=False, index=True
    )

    # Extension details
    original_delivery_date: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    new_delivery_date: Mapped[datetime] = mapped_column(DateTime, nullable=False)
    extension_days: Mapped[int] = mapped_column(Integer, nullable=False)

    # Approval
    requested_by_user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=False
    )
    reason: Mapped[str] = mapped_column(Text, nullable=False)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )

    # Relationships
    # order = relationship("Order")
    # requested_by = relationship("User")

    def __repr__(self) -> str:
        return f"<OrderDeliveryExtension order_id={self.order_id} +{self.extension_days} days>"


class OrderPaymentRefund(Base):
    """
    Payment refund tracking.

    Links order refunds to wallet/payment gateway transactions.
    """

    __tablename__ = "order_payment_refunds"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    order_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("orders.id"), nullable=False, index=True
    )

    # Refund details
    refund_amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    refund_reason: Mapped[RefundReason] = mapped_column(
        SAEnum(RefundReason), nullable=False
    )

    # Payment method specific
    payment_method: Mapped[PaymentMethod] = mapped_column(
        SAEnum(PaymentMethod), nullable=False
    )
    wallet_ledger_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("ledger_entries.id"), nullable=True, index=True
    )  # For WALLET refunds
    razorpay_refund_id: Mapped[Optional[str]] = mapped_column(
        String(100), nullable=True
    )  # For RAZORPAY refunds

    # Processing
    refund_status: Mapped[PaymentStatus] = mapped_column(
        SAEnum(PaymentStatus), nullable=False, default=PaymentStatus.PENDING
    )
    processed_by_user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=False
    )

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    processed_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)

    # Relationships
    order: Mapped["Order"] = relationship("Order", back_populates="refunds")
    # wallet_ledger = relationship("WalletLedger")
    # processed_by = relationship("User")

    def __repr__(self) -> str:
        return (
            f"<OrderPaymentRefund order_id={self.order_id} amount={self.refund_amount}>"
        )


class WebhookLog(Base):
    """
    Audit trail for ALL verified webhook payloads.
    Provides legal and financial proof of gateway notifications.
    """

    __tablename__ = "webhook_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    gateway: Mapped[str] = mapped_column(String(50), default="RAZORPAY")
    event_type: Mapped[str] = mapped_column(String(100), index=True)
    payload: Mapped[dict] = mapped_column(JSON, nullable=False)

    # Internal references (if found during processing)
    order_id: Mapped[Optional[int]] = mapped_column(
        Integer, ForeignKey("orders.id"), nullable=True, index=True
    )

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False, index=True
    )

    def __repr__(self) -> str:
        return f"<WebhookLog event={self.event_type} id={self.id}>"


class OrderReturnRequest(Base):
    """
    Tracks return/exchange requests from users.
    """

    __tablename__ = "order_return_requests"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    order_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("orders.id"), nullable=False, index=True
    )
    user_id: Mapped[int] = mapped_column(Integer, nullable=False)  # Requestor

    # Reason & Proof
    reason: Mapped[RefundReason] = mapped_column(SAEnum(RefundReason), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    proof_media_urls: Mapped[Optional[List[str]]] = mapped_column(JSON, nullable=True)

    # Admin Decision
    admin_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    reviewed_by_id: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    reviewed_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationships
    order: Mapped["Order"] = relationship("Order", back_populates="return_requests")


class BulkOrderFulfillmentBatch(Base):
    """
    Tracks bulk tracking number updates for orders.
    Processed asynchronously via Celery.
    """

    __tablename__ = "bulk_order_fulfillment_batches"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    batch_id: Mapped[str] = mapped_column(
        String(50), unique=True, index=True, nullable=False
    )
    vendor_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("vendors.id"), nullable=False, index=True
    )
    uploaded_by_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id"), nullable=False
    )

    filename: Mapped[str] = mapped_column(String(255), nullable=False)
    total_rows: Mapped[int] = mapped_column(Integer, default=0)
    successful_count: Mapped[int] = mapped_column(Integer, default=0)
    failed_count: Mapped[int] = mapped_column(Integer, default=0)

    status: Mapped[str] = mapped_column(
        String(20), default="pending"
    )  # pending, processing, completed, failed
    error_details: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime, nullable=True)

    def __repr__(self) -> str:
        return f"<BulkOrderFulfillmentBatch batch_id={self.batch_id} status={self.status}>"


# Late imports for SQLAlchemy mapper resolution
from app.themes.models import Kit
from app.disputes.models import OrderDispute
# ============================================================================
# Shopping Cart Models (New Architecture to prevent ID gaps)
# ============================================================================

class Cart(Base):
    """
    Transient shopping cart entity.
    Used to store items before they are converted into a formal Order.
    This prevents the 'orders' table sequence from being polluted with abandoned drafts.
    """
    __tablename__ = "carts"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id"), unique=True, nullable=False, index=True
    )
    
    # Financial snapshots (for UI display speed)
    subtotal_amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=0)
    tax_amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=0)
    shipping_amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=0)
    total_amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=0)
    
    # Timestamps
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), onupdate=func.now())

    # Relationships
    items: Mapped[List["CartItem"]] = relationship("CartItem", back_populates="cart", cascade="all, delete-orphan", lazy="selectin")
    user = relationship("User", backref="cart_record")


class CartItem(Base):
    """
    Individual items within a transient cart.
    """
    __tablename__ = "cart_items"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    cart_id: Mapped[int] = mapped_column(Integer, ForeignKey("carts.id"), nullable=False, index=True)
    
    product_id: Mapped[int] = mapped_column(Integer, ForeignKey("products.id"), nullable=False)
    variant_id: Mapped[Optional[int]] = mapped_column(Integer, ForeignKey("product_variants.id"), nullable=True)
    
    quantity: Mapped[int] = mapped_column(Integer, default=1)
    customization_data: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), onupdate=func.now())

    # Relationships
    cart: Mapped["Cart"] = relationship("Cart", back_populates="items")
    product = relationship("Product")
    variant = relationship("ProductVariant")
