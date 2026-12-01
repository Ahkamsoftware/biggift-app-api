# BigWish Platform - End-to-End Threat Model

**Author**: Principal Security Architect & Threat Modeling Specialist
**Date**: 2026-01-25
**Scope**: BigWish Corporate Gifting Platform (Core subsystems)

---

## 🗺️ PART 1 — SYSTEM BOUNDARIES & TRUST ZONES

The BigWish system is divided into distinct zones based on the level of trust and the sensitivity of the data/operations.

### Trust Zone Map
1.  **Public Internet**: Untrusted. Source of all external traffic.
2.  **Frontend Applications (Customer/Admin Portals)**: Semi-trusted. Logic here is easily bypassed; must never be the source of truth for pricing or permissions.
3.  **API Gateway / Backend (FastAPI)**: The Enforcement Zone. Validates all incoming requests.
4.  **Authentication Boundary**: Ensures "Who are you?".
5.  **RBAC Boundary**: Ensures "What can you do?".
6.  **Tenant Boundary (Vendor Isolation)**: Ensures "Can you see this vendor's data?".
7.  **Financial Ledger Boundary**: The "Fort Knox" zone. High integrity, immutability, and strict atomicity.
8.  **Admin Boundary**: Privileged zone for platform-wide operations.
9.  **External Services (Email/Mock, Payments)**: External trust. Outbound data must be sanitized; inbound webhooks must be verified.

### Boundary Definitions & Validation Logic
-   **Why Zones Exist**: To implement "Defense in Depth". A breach in the Frontend should not compromise the Financial Ledger.
-   **Unsafe Assumptions**: Never trust the `amount` sent from the frontend. Never assume a `vendor_id` in a URL parameter belongs to the requester's session.
-   **Validation Location**: Validation MUST occur at the point of entry into a higher trust zone (Service Layer/Repository).

---

## 🔐 PART 2 — AUTHENTICATION & SESSION THREATS

| Threat | Description | Mitigation in BigWish |
| :--- | :--- | :--- |
| **Credential Stuffing** | Massive automated login attempts using leaked creds. | Login rate limiting (applied at API gateway/FastAPI level). |
| **Token Theft** | Stealing JWTs from local storage/headers. | Short-lived access tokens (standard 30-60 mins); Token rotation for refresh tokens. |
| **Refresh Token Replay** | Reusing a stolen refresh token to get new access tokens. | Database-backed refresh tokens; hashed storage (`hash_token`); revocation on reuse detection. |
| **Session Fixation** | Forcing a session ID on a user. | JWT-based auth generates a completely new token upon successful login. |
| **Account Takeover** | Gaining full control of a user account. | `permissions_version` in JWT allows instant global logout/revocation if an account is flagged. |

---

## 🧩 PART 3 — AUTHORIZATION & RBAC THREATS

| Threat | Description | Mitigation in BigWish |
| :--- | :--- | :--- |
| **Role Misconfiguration** | Granting `ADMIN` perms to a `MEMBER`. | Atomic permissions defined in `app/core/permissions.py`; RBAC seed scripts for consistent state. |
| **Permission Drift** | Users retaining old perms after a role change. | `permissions_version` in JWT. Any role change bumps this version, making old tokens invalid immediately. |
| **Over-privileged Roles** | Roles having `DELETE` perms they don't need. | Implementation of "Least Privilege" principle in the RBAC schema. |
| **Admin Misuse** | Platform admins accessing vendor data without cause. | Explicit `AUDIT_READ` perms; administrative audit trails for every sensitive action. |

---

## 🏢 PART 4 — MULTI-TENANCY & VENDOR ISOLATION THREATS

| Threat | Description | Mitigation in BigWish |
| :--- | :--- | :--- |
| **Vendor ID Injection** | Changing URL params to see other vendor's data. | `TenantScopedRepository` automatically injects `where(model.vendor_id == user.vendor_id)`. |
| **Broken Tenant Guards** | Missing checks in specific service methods. | `enforce_tenant_match` decorator and `validate_tenant_access` utility for manual checks. |
| **Shared Admin Queries** | Admin views accidentally leaking cross-tenant data. | Safe admin views using scoped queries; `TenantContext` separation. |
| **Log-based Leakage** | Logging sensitive data with vendor context. | Sanitization in loggers; avoidance of logging full PII/Financial payloads. |

---

## 💰 PART 5 — WALLET, VOUCHER & FINANCIAL THREATS

| Threat | Description | Mitigation in BigWish |
| :--- | :--- | :--- |
| **Double Spending** | Racing two requests to drain a balance. | Atomic DB transactions; Idempotency keys in `LedgerEntry`; Check constraints on `amount > 0`. |
| **Ledger Tampering** | Updating a transaction record to clear a debt. | `LedgerEntry` is strictly immutable (Rules 1 & 7). Correction is only via reversing entries. |
| **Refund Abuse** | Claiming multiple refunds for one order. | `is_refunded` flag on `Order` + centralized state machine logic preventing re-entry into refund state. |
| **Wallet Manipulation** | Directly updating `wallets.balance`. | Balance must be calculated as `SUM(credits) - SUM(debits)`. The source of truth is the immutable ledger. |

---

## 📦 PART 6 — ORDER & STATE MACHINE THREATS

| Threat | Description | Mitigation in BigWish |
| :--- | :--- | :--- |
| **Skipping Order States** | Jumping from `PENDING_PAYMENT` to `SHIPPED`. | `OrderStateMachine.ALLOWED_TRANSITIONS` enforces strict, valid paths only. |
| **Illegal Cancellations** | Cancelling after an item has been shipped. | `NO_CANCELLATION_STATES` constant in the state machine (Processing, Shipped, Delivered). |
| **Status Tampering** | Changing status to `DELIVERED` to trigger vendor payment. | Status updates gated by specific permissions (`ORDER:UPDATE_STATUS`) and logged in `OrderStateHistory`. |
| **Replay of Transitions** | Retriggering a "Refund" event. | Terminal states (`CANCELLED`, `REFUNDED`) have no allowed next states. |

---

## 🎨 PART 7 — CUSTOMIZATION & VISUAL PROOF THREATS

| Threat | Description | Mitigation in BigWish |
| :--- | :--- | :--- |
| **Proof Tampering** | Swapping an approved high-res logo with a fake one. | `proof_hash` (SHA-256) stored in `VisualProof`. Verified at production time. |
| **Post-approval Edits** | Modifying customization data after the user approved. | `Customization` models become "Permanently Immutable" (rules 10, 11, 12) once approved/frozen. |
| **Price Manipulation** | Changing the server-side price via frontend dev tools. | Price impact (fixed/percentage) is calculated **server-side only** using `BrandingArea` rules. |
| **Fake Approvals** | System-auto-approving without real admin review. | `CustomizationApproval` requires explicit decision; manual audit trail captures approver IP/User-Agent. |

---

## 🔔 PART 8 — NOTIFICATION & EVENT ABUSE THREATS

| Threat | Description | Mitigation in BigWish |
| :--- | :--- | :--- |
| **Notification Spam** | Bombarding users with emails. | Rate limiting at the notification worker; deduplication using event logs. |
| **Event Poisoning** | Injecting malicious payloads into the event queue. | Events are immutable once logged; sanitization of payloads before processing. |
| **Cross-tenant Alerts** | Sending vendor A's order updates to vendor B. | `TenantContext` passed to `NotificationProcessor` ensuring tenant-safe routing. |
| **Silent Failures** | Critical "Order Failed" emails never arriving. | Event status tracking (`PENDING`, `SENT`, `FAILED`) + retry logic in the worker. |

---

## 🧑💼 PART 9 — ADMIN & INSIDER THREATS (CRITICAL)

| Threat | Description | Mitigation in BigWish |
| :--- | :--- | :--- |
| **Admin Refund Abuse** | Issuing refunds to personal wallets. | Dual control required for large amounts (policy-based); standard audit logging of all refund events. |
| **Unauthorized Role Changes** | Boosting an accomplice's permissions. | `ROLE:UPDATE` and `USER:ASSIGN_ROLE` restricted to platform root admins; change visibility in audit logs. |
| **Data Snooping** | Browsing tenant data without an active support ticket. | Access logs for sensitive queries; future: JIT (Just-In-Time) access for support staff. |
| **Silent Config Changes** | Changing global pricing rules in secret. | Configuration versioning and change audit trails. |

---

## 🌐 PART 10 — INFRASTRUCTURE & OPERATIONAL THREATS

| Threat | Description | Mitigation in BigWish |
| :--- | :--- | :--- |
| **DDoS** | Overwhelming the API with requests. | Rate limiting; CDN-level protection; horizontal scaling capacity. |
| **Log Leakage** | Storing PII or passwords in logs. | `SecretStr` usage for settings; proactive masking of sensitive fields in `extra_data`. |
| **Debug Mode Abuse** | Leaving `DEBUG=True` in production. | `verify_config.py` script to check environment variables before deployment. |
| **Backup Exposure** | Unprotected `biggift.db` database backups. | Encryption at rest for all database snapshots and file storage. |

---

## 🧪 PART 11 — ATTACK SCENARIOS

### Scenario 1: The "Rogue Vendor Admin"
-   **Attack Steps**: A compromised vendor admin attempts to use `payment_txn_id` from a different vendor to trigger a refund into their own account.
-   **Defense**: `TenantScopedRepository` prevents the admin from even "seeing" order IDs or payment IDs that don't belong to their `vendor_id`. The state machine check `Order.vendor_id == session.vendor_id` fails.
-   **Detection**: `security_audit_service.log_tenant_violation` triggers an alert for an attempted cross-tenant query.

### Scenario 2: The "Double-Debit Replay"
-   **Attack Steps**: Attacker captures a `POST /wallets/spend` request and replays it 10 times to drain a user's balance.
-   **Defense**: Each spend request requires a unique `idempotency_key`. The application attempts to create a `LedgerEntry` with this key; DB `UniqueConstraint` on `idempotency_key` rejects all but the first request.
-   **Detection**: DB logs show violation of unique constraint on `ledger_entries_idempotency_key_key`.

### Scenario 3: The "Post-Approval Proof Swap"
-   **Attack Steps**: A malicious insider at a production facility swaps the high-res embroidery file in S3 with a low-quality version to save time/cost.
-   **Defense**: The order system stores the `proof_hash` at the moment of customer approval. Before production starts, a checksum of the S3 file is compared against the `proof_hash`.
-   **Detection**: Hash mismatch error in production worker; system blocks the order from moving to the NEXT state in the factory flow.

---

## 📉 RESIDUAL RISKS & ASSUMPTIONS

1.  **Assumption**: The `SECRET_KEY` is stored securely (AWS Secrets Manager / Vault) and never committed to code.
2.  **Residual Risk**: Zero-day vulnerabilities in third-party libraries (FastAPI, SQLAlchemy, etc.). Mitigation: Regular `pip-audit` and dependency updates.
3.  **Residual Risk**: Physical security of the servers/data centers (Cloud provider responsibility).
4.  **Mitigation Reliance**: The system relies heavily on the `vendor_id` being correct in the JWT. If the auth service is compromised, isolation is breached.

---
**END OF REPORT**
