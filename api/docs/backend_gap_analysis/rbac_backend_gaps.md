# RBAC Backend Gap Analysis - Tech Audit Report

## 1. Multi-Tenant Navigation Restriction
*   **Screen**: `BrandStoresPage` / `CompanyEmployeesPage`
*   **Permission Expected**: `VENDOR_ADMIN_VIEW`
*   **Backend Enforcement Missing**: While the backend has a `TenantContext`, several admin endpoints in `app/vendors/routes.py` and `app/products/routes.py` do not strictly enforce that a user with `VENDOR_ADMIN` scope can **ONLY** see data for their `vendor_id`. The frontend currently relies on the user being "good" or the URL containing the ID. 

## 2. PII Data Masking
*   **Screen**: `UserManagementPage`
*   **Permission Expected**: `USER_PII_VIEW`
*   **Backend Enforcement Missing**: The `UserResponse` schema in `app/auth/schemas.py` and `app/users/routes.py` returns full email and phone numbers for every user record. There is no logic to mask this data (e.g., `jo****@gmail.com`) for sub-admins who do not have explicit PII permissions.

## 3. Financial Transaction Authority
*   **Screen**: `IssueVoucherPage`
*   **Permission Expected**: `WALLET_CREDIT_AUTHORIZE`
*   **Backend Enforcement Missing**: `VoucherTransactionsPage` allows issuing vouchers. The backend `app/wallets/models.py` has no "dual-approval" or "spending limit" constraint enforced at the API dependency level. Any user with a `WALLET` permission can trigger the transfer, regardless of the amount.

## 4. Setting Group Scoping
*   **Screen**: `SettingsPage`
*   **Permission Expected**: `SYSTEM_CONFIG_MANAGE`
*   **Backend Enforcement Missing**: `settings_service.py` allows full CRUD on settings. Gaps exist in restricting specific "System" settings (SMTP, DB) vs "Business" settings (Tax rates, Discount rules). A sub-admin with "Settings" permission can currently overwrite "System" secrets if they hit the raw API.

## 5. Role Assignment Prevention
*   **Screen**: `RoleManagementPage`
*   **Permission Expected**: `ROLE_ASSIGN_SUPER`
*   **Backend Enforcement Missing**: While `rbac/services.py` prevents assigning `ADMIN` scope to non-`ADMIN` users, it does not prevent a regular Admin from assigning the `SUPER_ADMIN` role to themselves or others unless they are already a Super Admin. This logic is partially in the service but missing as a FastAPI dependency guard on the endpoint.
