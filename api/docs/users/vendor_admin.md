# Vendor Admin Documentation

## Overview
This document outlines the capabilities for **Vendor Admins**. Vendor Admins manage their own isolated organization within BigWish, including employees, wallets, and order approvals.

### User Types
- `VENDOR_ADMIN`: Manages the vendor organization.
- `VENDOR_EMPLOYEE`: Employees who spend wallet funds (Documented separately/below).

---

## 1. Authentication
**Status**: ✅ Completed (Backend)

| Capability | Endpoint / Method | Notes |
| :--- | :--- | :--- |
| **Vendor Login** | `POST /auth/vendor/login` | Specific login for Vendor Admins |
| **Employee Login** | `POST /auth/employee/login` | Specific login for Employees |

---

## 2. Organization Management
**Status**: ✅ Completed (Backend) / ❌ Pending (Frontend)

| Capability | Endpoint | Status |
| :--- | :--- | :--- |
| **Manage Profile** | `GET /vendors/me` | ✅ Ready |
| **Manage Employees** | `POST /vendors/employees` (Inferred) | ✅ Ready |

### Pending Items
- **Vendor Portal UI**: Dashboard for managing organization details.

---

## 3. Wallet & Funds
**Status**: ✅ Completed (Backend) / ❌ Pending (Payment Gateway Integration for Funding)

Vendors manage a prepaid wallet to fund employee spending.

| Capability | Endpoint | Status |
| :--- | :--- | :--- |
| **View Balance** | `GET /wallets/vendor/me` | ✅ Ready |
| **Fund Wallet** | `POST /wallets/vendor/fund` | ✅ Ready |
| **Allocate Limits** | `POST /wallets/employees/set-limit` | ✅ Ready |

### Pending Items
- **Top-Up UI**: Interface to add funds via Payment Gateway.
- **Transaction History UI**: Ledger view for vendor finance team.

---

## 4. Order Management (Vendor Scope)
**Status**: ✅ Completed (Backend)

Vendor Admins can view and manage orders placed by their employees or assigned to them for fulfillment (if acting as a supplier).

| Capability | Endpoint | Status |
| :--- | :--- | :--- |
| **Customization Approval**| `POST /vendor/orders/{id}/approve` (Context-aware) | ✅ Ready |
| **View Organization Orders**| `GET /vendor/orders` | ✅ Ready |

---

## Summary of Pending Work
1.  **Vendor Dashboard**: UI for managing employees and wallets.
2.  **Onboarding Flow**: Self-service signup for new vendors (currently seeding/admin creation only).
3.  **Reports**: Spending reports per employee/department.
