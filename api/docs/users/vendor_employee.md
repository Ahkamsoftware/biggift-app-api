# Vendor Employee Documentation (Backend Only)

## Overview
This document outlines the **Backend Capabilities** for **Vendor Employees**.
Vendor Employees are corporate users who spend prepaid funds (Biggy Points) allocated by their Vendor Admin.

### User Type
- `VENDOR_EMPLOYEE`
- **Authentication**: Requires a specific login endpoint.
- **Payment Method**: Restricted to `WALLET` only.

---

## 1. Authentication
**Status**: ✅ Completed

| Capability | Backend Endpoint | Method | Notes |
| :--- | :--- | :--- | :--- |
| **Employee Login** | `/auth/employee/login` | `POST` | Returns JWT with `VENDOR_EMPLOYEE` role. |
| **Token Refresh** | `/auth/refresh` | `POST` | Standard token rotation. |

---

## 2. Wallet & Spending Management
**Status**: ✅ Completed
**Core Constraint**: Employees cannot use Razorpay. They can only spend wallet balance.

| Capability | Endpoint | Method | Backend Logic |
| :--- | :--- | :--- | :--- |
| **Check Balance** | `/api/wallets/balance` | `GET` | Fetches current available Biggy Points associated with Employee Profile. |
| **View Transactions**| `/api/wallets/transactions` | `GET` | returns history of allocations and spends (Ledger view). |
| **Spend Funds** | `/api/wallets/checkout` | `POST` | **Atomic Transaction**. Debits Employee Wallet -> Credits Platform. Uses Row-Level Locking. |
| **Refunds** | N/A (Admin Initiated) | `POST` | If order cancelled, funds auto-credit back to wallet via `SpendService.refund_order`. |

---

## 3. Order Management
**Status**: ✅ Completed

| Capability | Endpoint | Method | Backend Logic |
| :--- | :--- | :--- | :--- |
| **Place Order** | `/checkout` | `POST` | validated with `payment_method="WALLET"`. Fails if sufficient balance checks fail in `OrderService`. |
| **View My Orders**| `/my-orders` | `GET` | Filters orders by `user_id`. |
| **Track Delivery**| `/orders/{id}` | `GET` | Returns delivery status/tracking URL. |

---

## 4. Profile & Security
**Status**: ✅ Completed

| Capability | Endpoint | Method | Backend Logic |
| :--- | :--- | :--- | :--- |
| **Get Profile** | `/profiles/me` | `GET` | Returns Employee ID, Department, and Designation. |
| **Logout** | `/auth/logout` | `POST` | Revokes refresh token. |
