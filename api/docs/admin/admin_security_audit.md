# Admin Security Audit - BigWish Platform

## 1. Endpoint Protection Strategy

All Admin APIs are protected by a triple-layer security middleware:
1.  **Authentication**: Validates JWT signature and expiry.
2.  **User Type Guard**: Ensures the user belongs to the `ADMIN` persona.
3.  **RBAC Check**: Enforces `app/rbac/dependencies.py` which resolves if the specific permission (e.g., `ROLE_MANAGE`) is assigned to the user.

## 2. Config Misuse Risk Analysis

*   **Secret Masking**: `settings_service.py` supports an `is_secret` flag. 
    *   *Audit Finding*: Ensure the Admin API endpoint `/api/v1/admin/settings` does NOT return the actual values for secret fields (like `SMTP_PASSWORD`) in the list view.
*   **Configuration Drift**: Changes to platform currency or GST rates are not versioned in the current `SystemSetting` model.
    *   *Risk*: High impact on accounting if changed mid-quarter without historical snapshots.

## 3. Sensitive Data Exposure

*   **Employee Data**: Admin Module has access to PII for all employees. 
    *   *Audit Finding*: Access to `EmployeeProfile` lists should be restricted to a specific `PII_VIEW` permission, not granted by default to all sub-admins.
*   **Password Policies**: Backend enforces complex regex and hashing. However, the Admin Module has a "Reset Password" feature.
    *   *Audit Finding*: This should only trigger an email reset link, never allow an admin to set a password manually for another user.

## 4. Account Lockout & Session Rules

*   **Logic**: Enforced in `app/users/models.py`.
    *   `failed_login_attempts`: Tracks failed logins.
    *   `locked_until`: Timestamp for account freeze.
*   **2FA (MFA)**: Supporting `totp_secret` in the user model.
    *   *Critical Note*: MFA is optional. For high-privilege `is_superuser` accounts, MFA MUST be enforced via the `SecurityController`.

## 5. Admin Access Leakage Risks

| Violation | Severity | Detection Logic |
| :--- | :--- | :--- |
| **Cross-Tenant Access** | CRITICAL | Caught by `app/core/security_audit.py` if an admin attempts to query data mapped to a `vendor_id` they shouldn't access (if scoped). |
| **Privilege Escalation**| HIGH | `rbac/services.py` prevents assigning ADMIN roles to non-ADMIN users. |
| **Session Hijacking** | MEDIUM | Enforced via `HttpOnly` cookie-based JWTs and strict `User-Agent` + `IP` fingerprinting. |

## 6. Audit Logging Status

*   **Status**: `SecurityAuditLog` is implemented.
*   **Coverage**: Logs `TENANT_VIOLATION`, `PERMISSION_DENIED`, and `UNAUTHORIZED_ACCESS`.
*   **Missing**: Success-based audit logs for "Sensitive Data View" (e.g., when an admin exports a list of 10k employee emails).
