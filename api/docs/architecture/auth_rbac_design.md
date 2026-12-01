# Authentication & RBAC Architecture Design

**Author**: Principal Backend & Security Architect
**Date**: 2026-01-26
**Status**: APPROVED
**Scope**: Backend API & Security Enforcement

---

## 🚨 Non-Negotiable Core Constraints

1.  **Identity**: Single `users` table for all user types.
2.  **Profiles**: Separate profile tables (`admin_profiles`, `vendor_profiles`, etc.) linked 1:1 to `users`.
3.  **RBAC**: Permission-based only. Roles are just collections of permissions. 
    *   *Correct*: `has_permission("ORDER:VIEW")`
    *   *Incorrect*: `is_role("ADMIN")`
4.  **Tenancy**: Strict isolation enforced via `TenantContext` & `TenantScopedRepository`.
5.  **Tokens**: Role-agnostic. Tokens prove identity, not authorization.
6.  **Enforcement**: Server-side only. Client claims are ignored.

---

## 🔐 Part 1: Authentication APIs

**Principle**: Authentication answers "Who are you?". It does not answer "What can you do?".

### 1.1 Required Auth APIs

#### `POST /auth/login`
*   **Input**: `email`, `password`
*   **Behavior**:
    1.  Fetch user by `email`. If not found, return generic `401 Invalid credentials` (prevent enumeration).
    2.  Check `locked_until`. If future, deny.
    3.  Verify password hash (Argon2id).
    4.  If fail: Increment `failed_login_attempts`. If > Threshold (5), set `locked_until` (15 mins) and generic 401.
    5.  If success: Reset `failed_login_attempts` & `locked_until`. Update `last_login_at`.
    6.  **Tenant Context Check**: If user is vendor-linked, verify vendor is active.
    7.  **Issue Tokens**: Generate Access & Refresh tokens.
*   **Output**: `access_token`, `refresh_token`, `user_type`

#### `POST /auth/refresh-token`
*   **Input**: `refresh_token` (Cookie/Body)
*   **Behavior**:
    1.  Validate signature & expiration.
    2.  Check explicitly revoked tokens list (Redis/DB).
    3.  **Critical Security Check**: Verify `permissions_version` in token matches DB user's `permissions_version`. If mismatch, force re-login (Revocation capability).
    4.  Issue NEW Access Token. Rotate Refresh Token (optional but recommended).
*   **Output**: `access_token`

#### `POST /auth/logout`
*   **Input**: `refresh_token`
*   **Behavior**:
    1.  Add `refresh_token` JTI (ID) to Denylist/Revocation table.
    2.  Clear cookies (if applicable).
*   **Output**: `200 OK`

#### `POST /auth/forgot-password`
*   **Input**: `email`
*   **Behavior**:
    1.  Generate random 6-digit OTP or high-entropy token.
    2.  Store hash of token with expiration (15 mins).
    3.  Send email. **Always return 200 OK** even if email doesn't exist (Enumeration protection).

#### `POST /auth/verify-otp` & `POST /auth/reset-password`
*   **Behavior**: Standard verify & update flow. On success, **revoke all existing sessions** (bump `permissions_version`).

---

## 🔑 Part 2: Token Strategy

**Principle**: Stateless verification for performance, stateful revocation for security.

### 2.1 Token Specs (JWT)
*   **Access Token**:
    *   **Lifetime**: Short (15-30 minutes).
    *   **Payload**: `sub` (user_id), `u_type` (user_type), `p_ver` (permissions_version), `vid` (vendor_id - nullable).
    *   **NO PERMISSIONS IN TOKEN**: Permissions are too large and stale.
*   **Refresh Token**:
    *   **Lifetime**: Long (7-30 days).
    *   **Storage**: HttpOnly Cookie (Web) or Secure Storage (Mobile).
    *   **Payload**: `jti` (unique ID), `sub` (user_id).

### 2.2 Revocation Strategy
*   **Soft Revocation**: Short access token lifetime means compromised tokens expire quickly.
*   **Hard Revocation (Immediate)**:
    *   To kill sessions (e.g., banned user), increment `User.permissions_version` in DB.
    *   Middleware checks `token.p_ver == DB.p_ver` periodically (or on critical actions), OR `refresh_token` flow catches it on next cycle.

---

## 🧩 Part 3: Role & Permission Model (RBAC Core)

### 3.1 Entities
1.  **Permission**: Atomic ability.
    *   Format: `MODULE:ACTION` (e.g., `ORDER:VIEW`, `USER:CREATE`).
    *   Immutable code.
2.  **Role**: Named collection of permissions.
    *   Properties: `name`, `scope` (System/Vendor).
    *   Example: "Vendor Finance Manager" (Roles are business concepts).
3.  **RolePermission**: Many-to-Many map.
4.  **UserRole**: Many-to-Many map (User ↔ Role).

### 3.2 Required RBAC APIs

#### `GET /admin/roles`
*   List roles. Filter by scope.

#### `POST /admin/roles`
*   Create new role. Payload determines name and initial permission set.

#### `PUT /admin/roles/{id}/permissions`
*   **Input**: List of permission IDs.
*   **Behavior**: Full replacement of permissions for this role.
*   **Effect**: Immediate for new requests? No, requires cache invalidation or `p_ver` bump if relying on cached permissions.

#### `POST /admin/users/{id}/roles`
*   **Input**: `role_id`
*   **Behavior**: Assign role. **CRITICAL**: Increment `User.permissions_version` to invalidate old access tokens immediately on next refresh/check.

### 3.3 System vs Vendor Roles
*   **System Roles**: Can access cross-tenant data (Admin/Sub-Admin).
*   **Vendor Roles**: STRICTLY limited to `TenantScopedRepository` data.

---

## 🛡️ Part 4: Authorization Enforcement

**Principle**: Secure by Default. Denial is the default state.

### 4.1 The Stack
1.  **Auth Middleware**: 
    *   Validates JWT signature.
    *   Extracts `user_id`, `vendor_id`.
    *   Sets `request.state.user`.
2.  **Tenant Guard**:
    *   Ensure `request.headers['X-Tenant-ID']` matches `user.vendor_id` (if user is vendor).
    *   Admins must explicitly request `TenantContext`.
3.  **Permission Guard (Dependency)**:
    *   Resolver: `Required("ORDER:CREATE")`
    *   Logic: Load user's roles -> Flatten permissions -> Check existence.
    *   Optimization: Cache flattened permissions in Redis `user:{id}:perms` (TTL 5 mins or invalidation on change).
    *   **Decision**: Allow or 403 Forbidden.

### 4.2 Handling Denial
*   **401 Unauthorized**: Token missing or invalid.
*   **403 Forbidden**: Token valid, but permission missing.

---

## 🏢 Part 5: Tenant Isolation Hooks

**Principle**: "Cellular bulkhead" isolation. Accessing another vendor's data is PHYSICALLY impossible via standard queries.

### 5.1 Context Resolution
*   `TenantContext` is a thread-local/context-var dependency.
*   Injected into Repositories.

### 5.2 Implementation
*   **Query Injection**: 
    ```python
    class TenantScopedRepository:
        def get_query(self):
            return session.query(Model).filter(Model.vendor_id == ctx.vendor_id)
    ```
*   **Client Input Ignored**: Never trust `vendor_id` in request body for creation. Always overwrite with `ctx.vendor_id`.
*   **Admin Bypass**: Only specific "Super Admin" endpoints use `UnscopedRepository`.

---

## 📜 Part 6: Audit Logging

**Principle**: If it's not logged, it didn't happen.

### 6.1 Strategy
*   **Middleware/Decorator implementation**: Wrap sensitive endpoints.
*   **Storage**: Append-only table `audit_logs`.
*   **Data Points**:
    *   `who`: User ID, Email, IP Address.
    *   `what`: Action (e.g., `ROLE_UPDATE`), Target Resource ID.
    *   `changes`: Diff (Old Value -> New Value) for critical updates.
    *   `when`: Timestamp (UTC).

### 6.2 Protection
*   Audit logs are **Read-Only** for everyone (even Admins) via API.
*   Direct DB access required to delete (and that access is restricted).

---

## 🔐 Part 7: Security Controls

1.  **Rate Limiting**:
    *   Global: 1000 req/min.
    *   Auth (`/login`): 5 req/min per IP/User.
2.  **Password Security**:
    *   Algo: Argon2id (Memory hard).
    *   Policy: Min 12 chars, complexity check (Zxcvbn).
3.  **Account Lockout**:
    *   Exponential backoff or hard lock after 5 failed attempts.
4.  **Enumeration Protection**:
    *   Generic error messages ("Invalid email or password").
    *   Timing attack safe comparison.

---

## 🧪 Part 8: Common Mistakes (And Why To Avoid)

| Mistake | Consequence |
| :--- | :--- |
| **Putting Permissions in JWT** | Token bloat (header size limits). Permissions are stale until token expires (security risk for revocation). |
| **Trusting Client Roles** | "I am Admin" in JSON body. Trivial for attackers to send. Backend must source truth from DB. |
| **Hardcoded Role Checks** | `if user.role == 'ADMIN'`. Fragments logic. Hard to add `SUB_ADMIN` later without rewriting code. Use `has_permission('ADMIN_DASHBOARD:VIEW')`. |
| **Skipping Internal RBAC** | "It's a microservice, it's safe". Internal threat actors or SSRF can bypass frontend controls. |
| **Shared Admin Creds** | "Just use the root login". Destroys audit trail. Impossible to know WHO deleted the database. |

---
