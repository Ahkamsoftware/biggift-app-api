"""
Wallet & Ledger System for BigWish

This module implements a bank-grade financial system for voucher-based
corporate gifting. Key principles:

1. Wallets do NOT store balance directly
2. Balance is derived from immutable ledger entries
3. Every credit has a source, every debit has a reason
4. No transaction is ever deleted
5. Tenant money must NEVER mix

Wallet Types:
- Vendor Wallet: Owned by vendor (funding source)
- Employee Wallet: Owned by employee (spender)
- System Wallet: Platform-owned (reconciliation, refunds)
"""

from app.wallets.enums import (
    WalletType,
    WalletStatus,
    TransactionType,
    TransactionReason,
)
from app.wallets.models import Wallet
from app.wallets.ledger import LedgerEntry

__all__ = [
    "WalletType",
    "WalletStatus",
    "TransactionType",
    "TransactionReason",
    "Wallet",
    "LedgerEntry",
]
