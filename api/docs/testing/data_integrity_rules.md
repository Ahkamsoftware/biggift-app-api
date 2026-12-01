# Data Integrity Rules - BIGWISH Technical Audit

## 1. Mandatory Multi-Tenant Constraints
- **Vendor Scoping**: All models inheriting from `VendorMixin` or having `vendor_id` MUST have a `NOT NULL` constraint and a Foreign Key to `vendors.id`.
- **Tenant Isolation**: Queries at the Repository or Service layer MUST always include `vendor_id` in the `WHERE` clause for `VENDOR_ADMIN` and `VENDOR_EMPLOYEE` roles.
- **RESTRICT Deletion**: `Vendor` deletion MUST be `RESTRICTED` if active `Wallets` or `Orders` exist (verified in `app/wallets/models.py`).

## 2. Status Lifecycle Transitions (Non-Bypassable)
| Model | Status Field | Mandatory Sequence |
| :--- | :--- | :--- |
| **Order** | `status` | DRAFT -> [CANCELLED] or [SUBMITTED -> PAYMENT_CONFIRMED -> PROCESSING -> DISPATCHED -> COMPLETED] |
| **Customization**| `status` | DRAFT -> SUBMITTED -> [REJECTED (Revise) or APPROVED -> FROZEN] |
| **Theme** | `status` | DRAFT -> REVIEW -> PUBLISHED -> [UNPUBLISHED or ARCHIVED] |
| **VoucherReq** | `status` | PENDING -> [APPROVED or REJECTED] |

## 3. Uniqueness & Index Rules
- **SKU Uniqueness**: `Product.sku` and `ProductVariant.sku` must be globally unique.
- **Slug Uniqueness**: `Product.slug`, `Category.slug`, and `Vendor.slug` must be unique for SEO stability.
- **User Identity**: `User.email` MUST be unique and case-insensitive indexed.

## 4. Immutable Data Snapshots
- **OrderItem**: Once `Order.status` is `PAYMENT_CONFIRMED`, `product_name`, `product_sku`, and `unit_price` MUST NOT change.
- **Kit**: Once `Order.status` is `SUBMITTED`, `theme_title` and `theme_description` MUST NOT change.
- **LedgerEntry**: Records in `ledger_entries` are **APPEND-ONLY**. Deletion or updates are strictly forbidden by DB triggers/logic.

## 5. Wallet Integrity (Double-Entry Logic)
- **Zero-Sum Audit**: The current `Wallet` balance (calculated) MUST equal the sum of all `LedgerEntries` for that `wallet_id`.
- **Concurrency**: `Wallet.version` column must be incremented on every transaction to prevent double-spending.
- **Sign Check**: `REDEMPTION` entries must have negative amounts; `TOPUP` entries must have positive amounts.
