# Admin & Sub-Admin Documentation

## Overview
This document outlines the capabilities, endpoints, and pending requirements for the **Super Admin** and **Admin** (Sub-Admin) roles in the BigWish platform.

### User Types
- `SUPER_ADMIN`: Full system access, including critical configuration and RBAC management.
- `ADMIN`: Operational access for managing orders, products, and support tickets.

---

## 1. Authentication & Security
**Status**: ✅ Completed (Backend)

| Capability | Endpoint / Method | Notes |
| :--- | :--- | :--- |
| **Admin Login** | `POST /auth/admin/login` | Returns JWT + Refresh Token |
| **Token Refresh** | `POST /auth/refresh` | Rotates Refresh Token |
| **Logout** | `POST /auth/logout` | Revokes Refresh Token |

---

## 2. Order Management
**Status**: ✅ Completed (Backend) / ❌ Pending (Frontend)

Admin has full visibility into lifecycle management:

| Capability | Endpoint | Status |
| :--- | :--- | :--- |
| **View All Orders** | `GET /admin/orders` | ✅ Ready |
| **Filter Orders** | `GET /admin/orders?status=PROCESSING` | ✅ Ready |
| **Fulfillment Dashboard**| `GET /admin/fulfillment/processing` | ✅ Ready |
| **Cancel Order** | `POST /admin/orders/{id}/cancel` | ✅ Ready |
| **Mark Shipped** | `POST /admin/orders/{id}/mark-shipped` | ✅ Ready |
| **Mark Delivered** | `POST /admin/orders/{id}/mark-delivered` | ✅ Ready |
| **Force Complete** | `POST /admin/orders/{id}/complete` | ✅ Ready |
| **Audit Logs** | `GET /admin/payments/webhook-logs` | ✅ Ready |
| **Manual Reconcile** | `POST /admin/orders/{id}/reconcile` | ✅ Ready |

### Pending Items
- **Order Dashboard UI**: Visual interface for filtering and managing orders.
- **Shipment Integration**: Integration with real shipping provider APIs (currently manual entry).

---

## 3. Customization Workflow
**Status**: ✅ Completed (Backend) / ❌ Pending (Preview UI)

Admins are responsible for reviewing and approving user customization requests.

| Capability | Endpoint | Status |
| :--- | :--- | :--- |
| **Pending Approvals** | `GET /admin/fulfillment/pending-customizations` | ✅ Ready |
| **Approve Request** | `POST /admin/orders/{id}/approve-customization` | ✅ Ready |
| **Reject Request** | `POST /admin/orders/{id}/reject-customization` | ✅ Ready |
| **Request Changes** | `POST /admin/orders/{id}/request-clarification` | ✅ Ready |

### Pending Items
- **Visual Preview Tool**: Frontend component to render customization JSON (Text/Logo) onto product images for verification.

---

## 4. Dispute Resolution
**Status**: ✅ Completed (Backend) / ❌ Pending (Chat UI)

| Capability | Endpoint | Status |
| :--- | :--- | :--- |
| **Resolve Dispute** | `POST /disputes/{id}/resolve` (Inferred) | ✅ Ready |
| **Review Return** | `POST /admin/orders/returns/{id}/review` | ✅ Ready |

### Pending Items
- **Dispute Timeline UI**: Interface to view evidence and chat history.

---

## 5. Catalog & Content (CMS)
**Status**: ✅ Completed (Backend) / ❌ Pending (Editor UI)

| Capability | Endpoint | Status |
| :--- | :--- | :--- |
| **Manage Products** | `POST /products/*` | ✅ Ready |
| **Manage Stock** | `PATCH /products/{id}/stock` | ✅ Ready |
| **Manage CMS** | `POST /cms/contents` | ✅ Ready |
| **Publish Content** | `POST /cms/contents/{id}/publish` | ✅ Ready |

### Pending Items
- **WYSIWYG Editor**: Frontend editor for CMS content.
- **Bulk Import/Export**: Tools for CSV upload of products.

---

## Summary of Pending Work
1.  **Frontend Dashboard**: The Admin Panel UI is non-existent.
2.  **Reporting**: No aggregated analytics endpoints are currently exposed for sales reports.
3.  **Role Management**: UI for creating new Admins and assigning specific permissions.
