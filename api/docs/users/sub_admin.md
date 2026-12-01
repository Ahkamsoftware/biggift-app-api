# Sub-Admin (Platform Administrator) Documentation (Backend Only)

## Overview
This document outlines the **Backend Capabilities** for **Sub-Admins** (often referred to as Platform Admins or Content Moderators).
These users interpret the `ADMIN` role scope but have restricted permissions compared to `SUPER_ADMIN`.

### User Type
- `ADMIN` (with specific assigned Roles)
- **RBAC Enforcement**: All endpoints are guarded by `@require_permission`.

---

## 1. Role-Based Access Control (RBAC)
**Status**: ✅ Completed

Sub-Admins are defined by the Roles assigned to them. Common Sub-Admin roles implemented in `seed_rbac.py`:

| Role Name | Code | Permissions Included (Backend) |
| :--- | :--- | :--- |
| **Content Moderator** | `CONTENT_MODERATOR` | `PRODUCT_READ`, `PRODUCT_APPROVE`, `CONTENT_PUBLISH`, `CONTENT_REJECT`, `VENDOR_READ` |
| **Analytics Viewer** | `ANALYTICS_VIEWER` | `ANALYTICS_READ`, `ANALYTICS_EXPORT`, `REPORT_GENERATE`, `ORDER_READ` |

---

## 2. Moderation Operations
**Status**: ✅ Completed

Capabilities available to a **Content Moderator**:

| Capability | Endpoint | Method | Permission Required |
| :--- | :--- | :--- | :--- |
| **Approve Customization**| `/admin/orders/{id}/approve-customization`| `POST` | `ORDER_MANAGE` (or granular `PRODUCT_APPROVE`) |
| **Reject Customization** | `/admin/orders/{id}/reject-customization` | `POST` | `ORDER_MANAGE` |
| **Publish Content** | `/cms/contents/{id}/publish` | `POST` | `CONTENT_PUBLISH` |
| **View Vendors** | `/admin/vendors` | `GET` | `VENDOR_READ` |

---

## 3. Support Operations
**Status**: ✅ Completed

Capabilities available to a **Support Agent** (Custom Role):

| Capability | Endpoint | Method | Permission Required |
| :--- | :--- | :--- | :--- |
| **View Order** | `/orders/{id}` | `GET` | `ORDER_READ` (Access to any order) |
| **View History** | `/orders/{id}/history` | `GET` | `ORDER_READ` |
| **Resolve Dispute** | `/disputes/{id}/resolve` | `POST` | `DISPUTE_MANAGE` (Inferred) |
| **Track Shipment** | `/admin/orders/{id}/mark-shipped`| `POST` | `ORDER_SHIP` |

---

## 4. Analytics & Reporting
**Status**: ✅ Completed

Capabilities available to **Analytics Viewer**:

| Capability | Endpoint | Method | Permission Required |
| :--- | :--- | :--- | :--- |
| **Payment Logs** | `/admin/payments/webhook-logs` | `GET` | `ORDER_VIEW_ALL` |
| **Order Dashboard** | `/admin/orders` | `GET` | `ORDER_VIEW_ALL` |
| **Wallet Trails** | `/api/wallets/audit/{id}` | `GET` | `AUDIT_READ` |

---

## 5. Security & Isolation
**Status**: ✅ Completed

- **Token Expiry**: Sub-Admins have standard token lifetimes.
- **Audit Logging**: All Admin actions (Status changes, approvals) are logged in `OrderStateHistory` and `AuditLog`.
