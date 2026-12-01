from enum import Enum


class AuditAction(str, Enum):
    """Actions that can be audited."""

    CREATE = "CREATE"
    UPDATE = "UPDATE"
    DELETE = "DELETE"
    LOGIN = "LOGIN"
    EXPORT = "EXPORT"
    IMPORT = "IMPORT"
    APPROVE = "APPROVE"
    REJECT = "REJECT"
    AUTHORIZATION_SUCCESS = "AUTHORIZATION_SUCCESS"
    AUTHORIZATION_FAILURE = "AUTHORIZATION_FAILURE"
    STOCK_ADJUST = "STOCK_ADJUST"
    TOP_UP = "TOP_UP"
    TRANSFER = "TRANSFER"
    REDEEM = "REDEEM"


class AuditEntity(str, Enum):
    """Entities that can be audited."""

    PRODUCT = "PRODUCT"
    ORDER = "ORDER"
    USER = "USER"
    VENDOR = "VENDOR"
    BANNER = "BANNER"
    CONFIGURATION = "CONFIGURATION"
    SYSTEM = "SYSTEM"
    RBAC = "RBAC"
    ENQUIRY = "ENQUIRY"
    WALLET = "WALLET"
    VOUCHER = "VOUCHER"
    LEDGER = "LEDGER"
    CATEGORY = "CATEGORY"
