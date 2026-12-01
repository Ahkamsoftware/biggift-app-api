# Normal User & Employee Documentation

## Overview
This document outlines the capabilities for **Normal Users** (B2C Customers) and **Vendor Employees** (B2B Users). While they share the shopping experience, their payment methods and permissions differ.

### User Types
- `NORMAL_USER`: Public B2C customer using personal payments (Razorpay).
- `VENDOR_EMPLOYEE`: Corporate user using Company Wallet limits.

---

## 1. Authentication
**Status**: ✅ Completed (Backend)

| Capability | Endpoint / Method | Notes |
| :--- | :--- | :--- |
| **Register** | `POST /auth/register` | Normal Users only |
| **Login** | `POST /auth/login` | Normal Users (Employee uses `/auth/employee/login`) |
| **Forgot Password** | `POST /auth/forgot-password` | ✅ Ready |
| **Reset Password** | `POST /auth/reset-password` | ✅ Ready |

---

## 2. Shopping Experience
**Status**: ✅ Completed (Backend) / ❌ Pending (Storefront UI)

| Capability | Endpoint | Status | Notes |
| :--- | :--- | :--- | :--- |
| **Browse Products** | `GET /products` | ✅ Ready | Public access |
| **Search Products** | `GET /search/products` | ✅ Ready | Elastic/DB search |
| **View Product** | `GET /products/{id}` | ✅ Ready | |
| **Get Cart** | `GET /cart` | ✅ Ready | Persistent per user |
| **Add to Cart** | `POST /cart/items` | ✅ Ready | Validates Stock/Price |
| **Update Cart** | `PATCH /cart/items/{id}` | ✅ Ready | |
| **Remove Item** | `DELETE /cart/items/{id}` | ✅ Ready | |

### Pending Items
- **Product Gallery UI**: Filtering, Sorting, Image Zoom.
- **Kit Builder UI**: Visual interface for assembling gift kits.

---

## 3. Checkout & Payments
**Status**: ✅ Completed (Backend)

| Capability | Endpoint | Status | Notes |
| :--- | :--- | :--- | :--- |
| **Initiate Checkout** | `POST /checkout` | ✅ Ready | Creates Razorpay Order |
| **Retry Payment** | `POST /checkout/retry/{id}` | ✅ Ready | If payment failed |
| **Wallet Pay** | N/A (Internal Service) | ✅ Ready | **Employee Only** |

### Pending Items
- **Checkout Page UI**: Address Selection, Order Summary.
- **Payment Gateway Integration (Frontend)**: Razorpay.js integration.

---

## 4. Order Management
**Status**: ✅ Completed (Backend)

| Capability | Endpoint | Status |
| :--- | :--- | :--- |
| **My Orders** | `GET /my-orders` | ✅ Ready |
| **Order Details** | `GET /orders/{id}` | ✅ Ready |
| **Order History** | `GET /orders/{id}/history` | ✅ Ready |
| **Clarify Customization**| `POST /orders/{id}/clarify-customization` | ✅ Ready |
| **Return Request** | `POST /orders/{id}/return` | ✅ Ready |

### Pending Items
- **Tracking Page**: UI to show shipment status.
- **Invoices**: PDF Invoice generation/download.

---

## 5. Disputes & Support
**Status**: ✅ Completed (Backend)

| Capability | Endpoint | Status |
| :--- | :--- | :--- |
| **Raise Dispute** | `POST /disputes/` | ✅ Ready |
| **Upload Evidence** | `POST /disputes/evidence` | ✅ Ready |

### Pending Items
- **Chat Interface**: To discuss disputes with Admin.

---

## Summary of Pending Work
1.  **Storefront (Web/Mobile)**: The entire shopping application.
2.  **Values & Benefits**: UI for displaying "Why BigWish".
3.  **Profile Management**: Address book, saved cards (if applicable), avatar upload.
