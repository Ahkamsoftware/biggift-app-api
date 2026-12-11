"""
Order API Schemas

Pydantic schemas for order creation, checkout, and status tracking.
"""

from datetime import datetime
from decimal import Decimal
from typing import List, Optional, Dict
from pydantic import BaseModel, Field, validator
from app.orders.enums import (
    OrderStatus,
    PaymentMethod,
    PaymentStatus,
    DeliveryStatus,
    RefundReason,
)


# ============================================================================
# CART & CHECKOUT SCHEMAS
# ============================================================================


class CartItemCreate(BaseModel):
    """Schema for adding an item to the cart (DRAFT order)."""

    product_id: int = Field(..., description="Product ID")
    variant_id: Optional[int] = Field(
        None, description="Variant ID (if product has variants)"
    )
    quantity: int = Field(..., gt=0, le=1000, description="Quantity")
    customization_data: Optional[Dict] = Field(
        None, description="Initial customization data"
    )


class CartItemUpdate(BaseModel):
    """Schema for updating an existing cart item."""

    quantity: Optional[int] = Field(None, gt=0, le=1000)
    customization_data: Optional[Dict] = None


class CartItemResponse(BaseModel):
    """Frontend-optimized cart item response."""

    id: int
    product_id: int
    product_name: str
    product_sku: str
    variant_id: Optional[int]
    variant_attributes: Optional[Dict]
    quantity: int
    unit_price: Decimal
    total_price: Decimal
    currency: str = "INR"
    is_customizable: bool
    product_thumbnail_url: Optional[str] = None
    customization_data: Optional[Dict] = None

    # Formatted fields for frontend
    formatted_unit_price: str
    formatted_total_price: str

    class Config:
        from_attributes = True


class CartResponse(BaseModel):
    """Response schema for the current user's cart (DRAFT order)."""

    order_id: int = Field(..., validation_alias="id")
    order_number: str
    items: List[CartItemResponse]
    currency: str = "INR"
    subtotal_amount: Decimal
    tax_amount: Decimal
    shipping_amount: Decimal
    discount_amount: Decimal
    total_amount: Decimal
    has_customization: bool

    # Formatted fields
    formatted_subtotal: str
    formatted_tax: str
    formatted_shipping: str
    formatted_discount: str
    formatted_total: str

    class Config:
        from_attributes = True
        populate_by_name = True


class CheckoutItemCreate(BaseModel):
    """
    Schema for adding an item to checkout.

    CLIENT MUST NOT SEND: unit_price, total_price
    SERVER CALCULATES: All pricing based on product_id + variant_id
    """

    product_id: int = Field(..., description="Product ID")
    variant_id: Optional[int] = Field(
        None, description="Variant ID (if product has variants)"
    )
    quantity: int = Field(..., gt=0, le=1000, description="Quantity (1-1000)")
    customization: Optional[Dict] = Field(
        None, description="Customization data (if customizable)"
    )

    class Config:
        json_schema_extra = {
            "example": {
                "product_id": 123,
                "variant_id": 456,
                "quantity": 5,
                "customization": {
                    "branding_area_id": 1,
                    "content_type": "TEXT",
                    "text_content": "Happy Birthday!",
                    "text_font": "Arial",
                    "text_color": "#FF0000",
                },
            }
        }


class ShippingAddressCreate(BaseModel):
    """Shipping address for order delivery."""

    line1: str = Field(..., max_length=255)
    line2: Optional[str] = Field(None, max_length=255)
    city: str = Field(..., max_length=100)
    state: str = Field(..., max_length=100)
    pincode: str = Field(..., max_length=20)
    country: str = Field(default="India", max_length=100)
    phone: str = Field(..., max_length=20)

    class Config:
        json_schema_extra = {
            "example": {
                "line1": "123 Main Street",
                "line2": "Apartment 4B",
                "city": "Mumbai",
                "state": "Maharashtra",
                "pincode": "400001",
                "country": "India",
                "phone": "+91-9876543210",
            }
        }


class CheckoutCreate(BaseModel):
    """
    Schema for creating an order (checkout).

    SECURITY: Server validates all prices and product availability.
    """

    payment_method: PaymentMethod
    items: List[CheckoutItemCreate] = Field(..., min_length=1, max_length=100)
    shipping_address: ShippingAddressCreate
    notes: Optional[str] = Field(None, max_length=1000)

    @validator("items")
    def validate_items_not_empty(cls, v):
        if not v:
            raise ValueError("Order must contain at least one item")
        return v


class CheckoutModernCreate(BaseModel):
    """
    Schema for initiating checkout from an existing Cart.
    Used in modern decoupled flow.
    """

    shipping_address: ShippingAddressCreate
    payment_method: PaymentMethod = PaymentMethod.RAZORPAY
    notes: Optional[str] = None


# ============================================================================
# ORDER RESPONSE SCHEMAS
# ============================================================================


class OrderItemRead(BaseModel):
    """Raw DB snapshot for internal/admin use."""

    id: int
    product_id: int
    product_name: str
    product_sku: str
    variant_id: Optional[int]
    variant_attributes: Optional[Dict]
    quantity: int
    unit_price: Decimal
    total_price: Decimal
    currency: str = "INR"
    is_customizable: bool
    product_thumbnail_url: Optional[str] = None

    # Formatted fields
    formatted_unit_price: str
    formatted_total_price: str

    class Config:
        from_attributes = True


class OrderRead(BaseModel):
    """Order response schema."""

    id: int
    order_number: str
    user_id: int
    vendor_id: Optional[int]
    status: OrderStatus
    payment_method: PaymentMethod
    payment_status: PaymentStatus
    currency: str = "INR"

    # Financial details
    subtotal_amount: Decimal
    tax_amount: Decimal
    shipping_amount: Decimal
    discount_amount: Decimal
    total_amount: Decimal

    # Formatted fields
    formatted_subtotal: str
    formatted_tax: str
    formatted_shipping: str
    formatted_discount: str
    formatted_total: str
    item_count: int

    # Customization
    has_customization: bool

    # Delivery
    delivery_status: DeliveryStatus
    courier_name: Optional[str] = None
    tracking_number: Optional[str] = None
    tracking_url: Optional[str] = None
    expected_delivery_date: Optional[datetime]
    actual_delivery_date: Optional[datetime] = None
    completed_at: Optional[datetime] = None

    # Shipping address
    shipping_address_line1: str
    shipping_address_line2: Optional[str]
    shipping_city: str
    shipping_state: str
    shipping_pincode: str
    shipping_country: str
    shipping_phone: str

    # Timestamps
    created_at: datetime
    updated_at: datetime

    # Items (optional, can be loaded separately)
    items: Optional[List[OrderItemRead]] = None

    class Config:
        from_attributes = True


class OrderSummary(BaseModel):
    """Compact order summary for lists."""

    id: int
    order_number: str
    status: OrderStatus
    total_amount: Decimal
    currency: str = "INR"
    formatted_total: str
    item_count: int
    created_at: datetime

    class Config:
        from_attributes = True


class VendorOrderResponse(OrderRead):
    """
    Optimized order response for Vendor Admins.
    Includes employee/purchaser profile details for fulfillment.
    """

    employee_name: Optional[str] = None
    employee_department: Optional[str] = None
    employee_id_number: Optional[str] = None
    item_count: int = 0


class PaymentInitiationResponse(BaseModel):
    """Response after initiating payment."""

    order_id: int
    order_number: str
    payment_method: str
    amount: float
    status: str
    # For Razorpay
    razorpay_order_id: Optional[str] = None
    razorpay_key: Optional[str] = None
    # For Wallet
    available_balance: Optional[float] = None


class PaymentConfirmationRequest(BaseModel):
    """Request to confirm payment."""

    order_id: int
    # For Razorpay
    razorpay_payment_id: Optional[str] = None
    razorpay_signature: Optional[str] = None
    # For Wallet (no additional data needed)


# ============================================================================
# ORDER STATUS & HISTORY SCHEMAS
# ============================================================================


class OrderStatusUpdate(BaseModel):
    """Schema for updating order status (admin only)."""

    status: OrderStatus
    reason: Optional[str] = Field(None, max_length=500)


class OrderStateHistoryRead(BaseModel):
    """Order state history response."""

    id: int
    order_id: int
    from_status: Optional[OrderStatus]
    to_status: OrderStatus
    changed_by_user_id: int
    reason: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True


class OrderReturnRequestCreate(BaseModel):
    """Schema for creating a return request."""

    reason: str = Field(..., description="Reason for return")
    description: Optional[str] = Field(None, max_length=1000)
    proof_media_urls: Optional[List[str]] = Field(
        None, description="URLs to proof images/videos"
    )


class OrderReturnRequestRead(BaseModel):
    """Schema for reading a return request."""

    id: int
    order_id: int
    user_id: int
    reason: str
    description: Optional[str]
    proof_media_urls: Optional[List[str]]
    admin_notes: Optional[str]
    reviewed_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class OrderCancelRequest(BaseModel):
    """Schema for a customer-initiated order cancellation."""

    reason: str = Field(..., max_length=500, description="Reason for cancellation")


class OrderReturnCreate(BaseModel):
    """Schema for a customer-initiated return request."""

    reason: RefundReason
    description: str = Field(..., max_length=1000, description="Detailed explanation")
    proof_media_urls: Optional[List[str]] = Field(
        default=None, max_length=10, description="Photos of the damage or defect"
    )
