# Voucher & Biggy Point System - Technical Design

## 1. System Overview

The **Biggy Point** system is the internal currency of the BigWish platform, used primarily for corporate gifting and employee rewards. It is designed with bank-grade financial integrity, ensuring every "point" is accounted for.

## 2. Wallet Ledger Design

The system rejects the traditional `balance` field in favor of an **Event-Sourced Ledger**.

### 2.1 The Ledger Entity (`ledger_entries`)

| Field | Type | Description |
| :--- | :--- | :--- |
| **id** | UUID/Int | Unique identifier. |
| **wallet_id** | FK | Reference to the owner's wallet. |
| **amount** | Decimal | Amount (positive for Credit, negative for Debit). |
| **entry_type** | Enum | `ALLOCATION`, `PURCHASE`, `REFUND`, `EXPIRY`, `TRANSFER`. |
| **reference_id** | String | External ID (Order ID, Payment ID). |
| **metadata** | JSON | Context (e.g., "Diwali Bonus 2026"). |
| **checksum** | String | HMAC/Hash of the entry for tamper detection. |
| **created_at** | DateTime | Immutable timestamp. |

### 2.2 Balance Calculation
`Current Balance = SUM(amount) WHERE wallet_id = ? AND status = 'COMMITTED'`

## 3. Allocation Flow (B2B Corporate)

Corporate admins (Vendor Admins) distribute points to employees through a controlled workflow.

1.  **Top-up**: Vendor Admin pays Platform Admin (INR) -> Platform Admin credits Vendor's Master Wallet.
2.  **Selection**: Vendor Admin selects employees (Individual, Department, or Bulk CSV).
3.  **Distribution**: 
    - Master Wallet is debited.
    - Employee Wallets are credited.
    - Transaction is wrapped in a DB transaction to ensure atomicity.
4.  **Notification**: Employees receive email/push notification of the new points.

## 4. Voucher Lifecycle & Expiry

*   **Expiry Policy**: Points can be tagged with an `expiry_date`.
*   **Expiry Job**: A background worker (Celery/Cron) runs daily to:
    - Identify expired points.
    - Post a `DEBIT` entry with `entry_type = EXPIRY`.
    - Notify the user.
*   **Refund Rules**: If an order paid with Biggy Points is returned, the refund is credited back to the Wallet, NOT the original payment source (unless it was a split payment).

## 5. Fraud Prevention & Security

*   **Negative Balance Guard**: A DB check constraint and service-layer validation prevent any transaction that would result in a total balance < 0.
*   - **Optimistic Locking**: `version` field in the `wallets` table prevents race conditions during concurrent transactions.
*   **Audit Trail**: All wallet actions are logged with `actor_id` and `ip_address`.
*   **Reconcilliation**: Daily system-wide job to verify that `Sum(All Wallets) == Sum(Master Platform Wallet Assets)`.

## 6. Currency Handling

*   **Rate**: Fixed at 1 Biggy Point = 1 INR (Adjustable via System Config).
*   **Split Payments**: The Checkout system allows users to pay `X points` from wallet and `Y amount` via Razorpay. The system treats these as two separate payment components tied to one order.
