# Missing Backend APIs - Tech Audit Report

## 1. Dashboard & Analytics API
*   **API Name**: Get Global Dashboard Stats
*   **HTTP Method**: `GET`
*   **Endpoint Suggestion**: `/api/v1/admin/dashboard/metrics`
*   **Triggered From UI**: `UserManagementPage`, `VoucherTransactionsPage` (Metric Cards)
*   **Payload Required**: `None`
*   **Expected Response**: `{ total_revenue: float, active_users: int, new_orders: int, conversion_rate: float }`
*   **Priority**: HIGH
*   **Risk Level**: CRITICAL (Management cannot track platform health without this)

## 2. Content Management (CMS) Advanced Endpoints
*   **API Name**: Blog & Banner CRUD
*   **HTTP Method**: `GET/POST/PATCH/DELETE`
*   **Endpoint Suggestion**: `/api/v1/cms/posts`
*   **Triggered From UI**: `ContentManagementPage`
*   **Payload Required**: `{ title: str, category: str, content: html/md, banner_image: url, status: ENUM }`
*   **Expected Response**: `PaginatedResponse[Post]`
*   **Priority**: MEDIUM
*   **Risk Level**: HIGH (Marketing depends on this for SEO and promotions)

## 3. Wallet & Transaction Reporting
*   **API Name**: Get Client Wallet Summary
*   **HTTP Method**: `GET`
*   **Endpoint Suggestion**: `/api/v1/wallets/clients/summary`
*   **Triggered From UI**: `VoucherTransactionsPage` (Client Summary Tab)
*   **Payload Required**: `vendor_id (optional)`
*   **Expected Response**: `{ client_id: int, total_issued: decimal, total_redeemed: decimal, balance: decimal }`
*   **Priority**: MEDIUM
*   **Risk Level**: HIGH (Financial reconciliation gap)

## 4. Product Customization - Price Engine
*   **API Name**: Calculate Customization Upcharge
*   **HTTP Method**: `POST`
*   **Endpoint Suggestion**: `/api/v1/customizations/calculate-price`
*   **Triggered From UI**: Product Detail / Cart Selection
*   **Payload Required**: `{ product_id: int, variant_id: int, options: { branding_area: str, type: str, color_count: int } }`
*   **Expected Response**: `{ base_price: decimal, upcharge: decimal, final_price: decimal }`
*   **Priority**: HIGH
*   **Risk Level**: MEDIUM (Loss of profit if frontend and backend values mismatch)

## 5. System Configuration UI Sync
*   **API Name**: Get/Update Dynamic Settings
*   **HTTP Method**: `GET/PATCH`
*   **Endpoint Suggestion**: `/api/v1/core/settings/group/{group_name}`
*   **Triggered From UI**: `SettingsPage`
*   **Payload Required**: `{ key: value }`
*   **Priority**: LOW
*   **Risk Level**: LOW (Operational inconvenience)
