"""
Order System Enums

Defines all enumeration types for the order management system.
These enums enforce the state machine and business rules.
"""

from enum import Enum


class OrderStatus(str, Enum):
    """
    Order lifecycle states - IMMUTABLE SEQUENCE.

    State transitions are strictly controlled by the state machine.
    Invalid transitions will hard-fail to prevent data corruption.

    Terminal states: DELIVERED, CANCELLED, REFUNDED
    """

    # Pre-payment states
    DRAFT = "DRAFT"  # Cart stage, no money moved
    PENDING_PAYMENT = "PENDING_PAYMENT"  # Checkout initiated, payment not confirmed
    PAYMENT_FAILED = "PAYMENT_FAILED"  # Payment attempt failed

    # Post-payment states
    PAYMENT_CONFIRMED = "PAYMENT_CONFIRMED"  # Money/points locked

    # Customization workflow states
    CUSTOMIZATION_PENDING_APPROVAL = (
        "CUSTOMIZATION_PENDING_APPROVAL"  # Awaiting admin/vendor approval
    )
    CUSTOMIZATION_REJECTED = "CUSTOMIZATION_REJECTED"  # Customization denied

    # Production & delivery states
    PROCESSING = "PROCESSING"  # Order accepted/Production queued
    IN_PRODUCTION = "IN_PRODUCTION"  # Actual manufacturing/assembly
    QUALITY_CHECK = "QUALITY_CHECK"  # QA before shipping
    SHIPPED = "SHIPPED"  # Handed to courier
    DELIVERED = "DELIVERED"  # Successfully delivered
    COMPLETED = "COMPLETED"  # Lifecycle closed (terminal)

    # Return/Dispute states
    RETURN_REQUESTED = "RETURN_REQUESTED"  # User requested return/replacement
    RETURN_APPROVED = "RETURN_APPROVED"  # Admin approved return
    RETURN_RECEIVED = "RETURN_RECEIVED"  # Item received at warehouse
    RETURN_INSPECTED = "RETURN_INSPECTED"  # Item quality check complete
    RETURN_REJECTED = "RETURN_REJECTED"  # Admin rejected return

    # Failure states
    CANCELLED = "CANCELLED"  # Order cancelled pre-processing (terminal)
    REFUNDED = "REFUNDED"  # Money/points returned (terminal)


class PaymentMethod(str, Enum):
    """
    Payment method used for order.

    WALLET: Vendor employee using allocated points
    RAZORPAY: Normal user using real money (₹)
    """

    WALLET = "WALLET"
    RAZORPAY = "RAZORPAY"


class PaymentStatus(str, Enum):
    """
    Payment transaction status.

    Separate from order status to handle payment-specific states.
    """

    PENDING = "PENDING"  # Payment initiated
    AUTHORIZED = "AUTHORIZED"  # Payment authorized but not captured
    CAPTURED = "CAPTURED"  # Payment captured (money secured)
    FAILED = "FAILED"  # Payment failed
    REFUNDED = "REFUNDED"  # Payment refunded
    PARTIALLY_REFUNDED = "PARTIALLY_REFUNDED"  # Partial refund issued
    APPROVAL_PENDING = "APPROVAL_PENDING"  # Refund requires admin approval


class CustomizationApprovalStatus(str, Enum):
    """
    Customization approval workflow status.

    Only applicable for customizable products.
    """

    PENDING = "PENDING"  # Awaiting approval
    APPROVED = "APPROVED"  # Approved by admin/vendor
    REJECTED = "REJECTED"  # Rejected by admin/vendor
    CLARIFICATION_REQUESTED = (
        "CLARIFICATION_REQUESTED"  # Vendor requesting better assets (logo/text)
    )
    NOT_REQUIRED = "NOT_REQUIRED"  # Non-customizable product


class DeliveryStatus(str, Enum):
    """
    Delivery tracking status.

    Separate from order status to track courier-specific states.
    """

    NOT_DISPATCHED = "NOT_DISPATCHED"  # Not yet shipped
    IN_TRANSIT = "IN_TRANSIT"  # With courier
    LOCAL_COURIER_ASSIGNED = (
        "LOCAL_COURIER_ASSIGNED"  # Assigned to local delivery partner
    )
    OUT_FOR_DELIVERY = "OUT_FOR_DELIVERY"  # Final mile delivery
    DELIVERED = "DELIVERED"  # Successfully delivered
    FAILED = "FAILED"  # Delivery attempt failed
    RETURNED = "RETURNED"  # Returned to sender


class RefundReason(str, Enum):
    """
    Reason for refund - audit trail.
    """

    CUSTOMIZATION_REJECTED = (
        "CUSTOMIZATION_REJECTED"  # Admin/vendor rejected customization
    )
    USER_CANCELLED = "USER_CANCELLED"  # User cancelled before processing
    PAYMENT_FAILED = "PAYMENT_FAILED"  # Payment failed after order creation
    PRODUCT_DEFECTIVE = "PRODUCT_DEFECTIVE"  # Product quality issue
    DELIVERY_FAILED = "DELIVERY_FAILED"  # Could not deliver
    USER_RETURN = "USER_RETURN"  # User returned after delivery
    ADMIN_ADJUSTMENT = "ADMIN_ADJUSTMENT"  # Manual admin refund
    FRAUD = "FRAUD"  # Fraudulent order
