"""
Wallet System Enums

Defines all enumeration types for the wallet and ledger system.
"""

from enum import Enum


class WalletType(str, Enum):
    """
    Wallet ownership types.

    VENDOR: Owned by vendor (brand store/company) - funding source
    EMPLOYEE: Owned by employee - spender
    SYSTEM: Platform-owned - reconciliation, refunds, platform fees
    """

    VENDOR = "VENDOR"
    EMPLOYEE = "EMPLOYEE"
    SYSTEM = "SYSTEM"


class WalletStatus(str, Enum):
    """
    Wallet operational status.

    ACTIVE: Normal operations allowed
    FROZEN: Temporarily suspended (fraud investigation, employee termination)
    CLOSED: Permanently closed (cannot be reopened)
    """

    ACTIVE = "ACTIVE"
    FROZEN = "FROZEN"
    CLOSED = "CLOSED"


class TransactionType(str, Enum):
    """
    Direction of money movement.

    CREDIT: Money added to wallet (positive)
    DEBIT: Money removed from wallet (negative)

    Note: Amount is always stored as positive; type determines direction.
    """

    CREDIT = "CREDIT"
    DEBIT = "DEBIT"


class TransactionReason(str, Enum):
    """
    Business reason for transaction.

    This enum provides complete audit trail of WHY money moved.
    """

    # Vendor wallet operations
    VOUCHER_PURCHASE = "VOUCHER_PURCHASE"  # Vendor buys vouchers with real money
    ALLOCATION_TO_EMPLOYEE = "ALLOCATION_TO_EMPLOYEE"  # Vendor allocates to employee
    VOUCHER_EXPIRED_REVERSAL = (
        "VOUCHER_EXPIRED_REVERSAL"  # Expired credits return to vendor
    )

    # Employee wallet operations
    ALLOCATION_FROM_VENDOR = "ALLOCATION_FROM_VENDOR"  # Employee receives allocation
    ORDER_PAYMENT = "ORDER_PAYMENT"  # Employee spends on order
    ORDER_REFUND = "ORDER_REFUND"  # Order cancelled, money returned
    VOUCHER_EXPIRED = "VOUCHER_EXPIRED"  # Expired credits removed

    # System wallet operations
    PLATFORM_FEE = "PLATFORM_FEE"  # Platform commission
    RECONCILIATION_ADJUSTMENT = "RECONCILIATION_ADJUSTMENT"  # Manual correction
    REFUND_PROCESSING = "REFUND_PROCESSING"  # Intermediate refund step

    # Special cases
    MANUAL_ADJUSTMENT = "MANUAL_ADJUSTMENT"  # Admin correction (requires approval)
    FRAUD_REVERSAL = "FRAUD_REVERSAL"  # Fraudulent transaction reversal
    PERSONAL_TOP_UP = "PERSONAL_TOP_UP"  # Employee manually tops up their wallet
    ADMIN_DIRECT_CREDIT = "ADMIN_DIRECT_CREDIT"  # Super Admin manually credits vendor
    VENDOR_TOP_UP = "VENDOR_TOP_UP"  # Vendor manually tops up their wallet via Razorpay
    VOUCHER_REDEMPTION = "VOUCHER_REDEMPTION"  # Employee redeems a voucher code
    LOYALTY_EARNING = "LOYALTY_EARNING"  # Points earned from purchases
