# Integration Test Scenarios - BIGWISH Technical Audit

## 1. High-Concurrency Wallet Scenario
*   **Scenario Name**: Bulk Point Allocation (Stressor)
*   **Models Used**: `Vendor`, `Wallet`, `EmployeeProfile`, `LedgerEntry`
*   **Action**: Vendor Admin allocates ₹100 to 1,000 employees simultaneously.
*   **Expected Result**: Every employee wallet credits ₹100; Vendor Wallet debits ₹1,00,000. No race conditions due to `Wallet.version` (Optimistic Locking).
*   **Risk Area**: Database Deadlocks during high-volume ledger writes.

## 2. Theme Lifecycle Consistency
*   **Scenario Name**: Theme Snapshot (Kit) Drift Protection
*   **Models Used**: `Theme`, `Product`, `Order`, `Kit`, `KitItem`
*   **Action**: Admin updates Product price in Catalog *after* User adds Theme to cart but *before* checkout.
*   **Expected Result**: `KitItem` preserves the original price (Snapshot integrity). Order total remains unchanged.
*   **Risk Area**: Pricing drift if the order logic re-fetches from `Product` instead of `KitItem`.

## 3. Restricted Branding Enforcement
*   **Scenario Name**: Invalid Customization Block
*   **Models Used**: `Product`, `BrandingArea`, `Customization`
*   **Action**: User attempts to upload 10MB logo to an area limited to 5MB.
*   **Expected Result**: Pydantic validation fails at API layer; `Customization` record is not created.
*   **Risk Area**: Frontend-only validation bypass; backend must enforce `BrandingArea` constraints.

## 4. RBAC Tenant Cross-Talk
*   **Scenario Name**: Multi-Tenant Data Leak (Security)
*   **Models Used**: `User`, `Vendor`, `Order`
*   **Action**: Vendor Admin A attempts to view `Order` with ID belonging to Vendor B.
*   **Expected Result**: 403 Forbidden / 404 Not Found.
*   **Risk Area**: Missing `vendor_id` filter in the SQLAlchemy query builder for high-level admin routes.

## 5. Content State Transitions
*   **Scenario Name**: Published Draft Leak
*   **Models Used**: `Content`, `ContentVersion`
*   **Action**: Guest user attempts to access Blog post with status `DRAFT`.
*   **Expected Result**: 404 Not Found.
*   **Risk Area**: Global visibility queries lacking `status == PUBLISHED` constraint.
