# Pending Tasks: Auth & RBAC Implementation

**Status**: Ready for Execution
**Priority**: High (Security Critical)

This checklist bridges the gap between the `Auth & RBAC Design` and the current codebase.

## 🔴 Critical Path (Security Enforcement)

### 1. Tenant Isolation Integration (The "Bulkhead" Strategy)
The core infrastructure (`TenantContext`, `TenantScopedRepository`) exists but is not used in domain services.
- [ ] **Refactor Order Repository**: 
    - [ ] Update `list_all_orders` in `app/orders/routes.py` to use `TenantScopedRepository`.
    - [ ] Ensure "Vendor Admin" can ONLY see orders for their `vendor_id`.
    - [ ] Ensure "Platform Admin" can see ALL orders (bypass mode).
- [ ] **Refactor Product APIs**:
    - [ ] Apply `@require_tenant_context` to all Vendor Product Create/Edit/Delete routes.
    - [ ] Enforce `vendor_id` injection on Product creation (ignore client input).
- [ ] **Cross-Tenant Test**: Verify that accessing `GET /orders/{id_of_other_vendor}` returns 404/403.

### 2. Token Security Hardening
- [ ] **Immediate Revocation Check**:
    - [ ] Update `app/auth/dependencies.py` to strictly check `token.permissions_version == user.permissions_version`.
    - [ ] Ensure changing a role (in RBAC API) increments the user's version.
- [ ] **Logout**:
    - [ ] Implement `revoke_all_user_tokens` helper exposure in the API for "Remote Logout".

### 3. Role Seeding & Assignments
- [ ] **Seed Setup**:
    - [ ] Create a script `scripts/seed_roles.py` to populate:
        - `SUPER_ADMIN` (All permissions)
        - `VENDOR_ADMIN` (Manage own Products/Orders/Employees)
        - `VENDOR_EMPLOYEE` (View Orders, Update Fulfillment)
        - `CUSTOMER` (Manage own Cart/Orders)

## 🟠 Secondary Priority (Observability & Ops)

### 4. Audit Logging Completeness
- [ ] **Global Audit Middleware**:
    - [ ] Create middleware to log *all* write operations (`POST`, `PUT`, `DELETE`) regardless of module.
    - [ ] Ensure logs include `tenant_id` context.

### 5. Frontend Alignment (API Contracts)
- [ ] **Permission Exposure**:
    - [ ] Ensure `/auth/me` or `/users/me` returns the full list of permissions (code strings) so the UI can hide/show buttons.

## 🟢 Low Priority / Cleanup

- [ ] **Cleanup Legacy Routes**: Remove any old hardcoded `if user.is_admin:` checks and replace with `@require_permission`.
- [ ] **Token Rotation Settings**: Move token expiry durations to `.env`.
