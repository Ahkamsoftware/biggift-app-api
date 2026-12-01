# Missing Backend Business Logic - Tech Audit Report

## 1. Multi-Step Onboarding Logic
*   **Logic Name**: Automated Vendor Provisioning
*   **UI Behavior**: Clicking "Approve" on a Brand Store Request in `BrandStoresPage`.
*   **Required Backend Processing**: 
    1.  Create `Vendor` entity.
    2.  Provision `Wallet` for the vendor.
    3.  Create `User` with `VENDOR_ADMIN` role.
    4.  Generate temporary credentials and send "Welcome" email.
*   **Impact if Missing**: Manual manual setup required for every client; high operational overhead.

## 2. Advanced Customization Rules
*   **Logic Name**: Branding Area Constraint Validator
*   **UI Behavior**: Admin defines branding areas in Product Wizard.
*   **Required Backend Processing**: Validate that the number of colors or the dimensions of a logo chosen by a user fit within the `BrandingArea` defined for that SKU. Frontend currently handles this in local state, but the backend does not enforce these bounds on order creation.
*   **Impact if Missing**: Risk of accepting unprintable/unfulfillable orders.

## 3. SEO Leak Prevention (Draft vs Publish)
*   **Logic Name**: Content Lifecycle Gatekeeper
*   **UI Behavior**: "Publish" toggle in `BannerManagementPage`.
*   **Required Backend Processing**: Prevent publishing if SEO meta bits are missing. Backend currently has the `ContentStateMachine` but frontend does not feed the specific `meta_title` or `meta_description` fields required by the `REVIEW` and `PUBLISHED` states.
*   **Impact if Missing**: Negative SEO impact due to empty meta tags on live pages.

## 4. Voucher Fraud Detection
*   **Logic Name**: Wallet Multi-Spend Lock
*   **UI Behavior**: Bulk "Issue Vouchers" in `VoucherTransactionsPage`.
*   **Required Backend Processing**: Locking the vendor wallet during a bulk employee allocation to prevent concurrent transactions from exceeding the ledger balance. Currently, the backend uses simple ledger entries but lacks a high-concurrency lock mechanism for large client portfolios.
*   **Impact if Missing**: Risk of wallet balances going negative under heavy load.

## 5. Notification Triggering Logic
*   **Logic Name**: Cross-Module Event Hooks
*   **UI Behavior**: Admin approves a product request.
*   **Required Backend Processing**: Triggers an email/push to the Vendor that their product is now live.
*   **Impact if Missing**: Vendors must manually check status, leading to poor partner experience.
