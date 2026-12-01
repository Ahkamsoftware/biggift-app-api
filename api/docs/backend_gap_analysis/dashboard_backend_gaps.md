# Dashboard Metric Backend Gaps - Tech Audit Report

## 1. Overview Analytics
*   **Metric Name**: Total Dashboard Summary
*   **UI Display**: 4 Metric Cards (Total Revenue, Active Users, Vouchers Issued, Conversion Rate) in the Admin Home.
*   **Backend Data Needed**: Aggregate queries from `orders`, `users`, and `wallets` tables. 
*   **Status**: **MOCKED**. Frontend uses a fixed constant object. No endpoint exists to calculate these across the multi-tenant base.

## 2. Real-Time Conversion Tracking
*   **Metric Name**: Vendor Performance Funnel
*   **UI Display**: A bar chart showing Product Views vs. Added to Cart vs. Ordered.
*   **Backend Data Needed**: Event tracking data. Backend currently lacks a `tracking` or `events` module to capture `PRODUCT_VIEW` or `ADD_TO_CART` actions.
*   **Status**: **MISSING**. UI shows a placeholder chart with static data.

## 3. Financial Velocity
*   **Metric Name**: Voucher Redemption Trend
*   **UI Display**: Line chart showing redemption frequency over the last 30 days.
*   **Backend Data Needed**: Time-series aggregation of `WalletTransaction` records where type is `REDEMPTION`.
*   **Status**: **MISSING**. Backend has the raw data in the ledger but no aggregation endpoint for high-performance chart rendering.

## 4. User Growth Velocity
*   **Metric Name**: Lead-to-Admin Conversion
*   **UI Display**: Pie chart of Lead Sources (Contact Us vs. Catalogue Download).
*   **Backend Data Needed**: Count of `Lead` records grouped by `source`.
*   **Status**: **MISSING**. `app/cms/lead_service.py` has `get_leads` but lacks a `get_lead_stats` method.

## 5. System Health Monitoring
*   **Metric Name**: API Latency / Error Rate
*   **UI Display**: Status indicators in `Settings` or `System Health` dashboard.
*   **Backend Data Needed**: Logs from `Middleware` or an Prometheus-integrated health check endpoint.
*   **Status**: **CONCEPTUAL**. No frontend screen or backend data source currently exists.
