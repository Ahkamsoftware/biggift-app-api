# Admin Workflow Analysis - BigWish Platform

## 1. Product Creation Workflow (4-Section Blueprint)

The product lifecycle in BigWish is designed to ensure maximum data density for enterprise B2B customers.

1.  **Identity Section**: 
    *   *System Action*: Generates a unique Slug and SKU if not provided.
    *   *Validation*: SKU must be globally unique.
2.  **Specifications Section**:
    *   *System Action*: Stores dynamic JSON attributes (Weight, Material, Dimensions).
    *   *Complexity*: Supports nested key-value pairs for technical catalogues.
3.  **Customization Mapping**:
    *   *System Action*: Defines `BrandingAreas` on the product.
    *   *Audit*: Admins map pricing impacts (e.g., +10% for sleeve print).
4.  **Media & Mapping**:
    *   *System Action*: Links variants (Color/Size) to specific image assets.
    *   *Terminal State*: Moves from `DRAFT` to `READY`.

## 2. Content Publishing Lifecycle

Enforced by `app/cms/state_machine.py`, the publishing flow prevents "SEO leak" of incomplete content.

*   **Logic Engine**: 
    *   **DRAFT**: No mandatory fields.
    *   **REVIEW**: Requires Title, Content, and SEO Meta (Title/Description).
    *   **PUBLISHED**: Validates `canonical_url` and triggers the `auto_publish` scheduler.
*   **Blockers**: Transition to `PUBLISHED` is blocked if `meta_title` exceeds 70 characters (SEO Best Practice).

## 3. Brand Store Approval Lifecycle

Onboarding a new corporate client is a multi-step platform event.

1.  **Request Capture**: Public B2B lead is captured.
2.  **Admin Review**: Admin validates company credentials and KYC.
3.  **Approval Action**: Triggers `app/vendors/services.py` to:
    *   Create a `Vendor` entity.
    *   Create a `VendorAdmin` user.
    *   Allocate a `System Master Wallet` for the vendor.
    *   Send credentials via the SMTP service.

## 4. Voucher Issuance Flow

High-integrity point allocation for corporate employees.

*   **Input**: Selection of users (Individual, Batch, or Department).
*   **Ledger Action**: 
    1.  Atomically debit Vendor Wallet.
    2.  Atomically credit Employee Wallets.
    3.  Create distinct `LedgerEntry` for each transaction (Credit & Debit).
*   **Concurrency**: Uses optimistic versioning (`version` column) to prevent double-spending during bulk distribution.

## 5. Security Settings Impact Flow

Changes to system configurations have immediate global impact.

*   **Workflow**: Admin updates "Max Login Attempts" or "Session Timeout".
*   **System Action**: `settings_service.py` commits to DB and **invalidates Redis cache**.
*   **Propagation**: Subsequent `auth` middleware calls fetch updated rules from Redis, forcing new security policies without server restart.
