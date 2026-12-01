# Missing Enterprise Features - BigWish Roadmap

To evolve BigWish from a functional platform to a world-class Enterprise SaaS, the following modules and features are recommended for for the next two quarters.

## 1. High-Priority Modules

### 1.1 Refund & Dispute Management (Advanced)
*   **Current State**: Basic order refund flag.
*   **Goal**: A dedicated module for "Refund Lifecycles" with sub-states like `REQUESTED`, `IN_REVIEW`, `PICKUP_SCHEDULED`, `REJECTED`, `CREDITED`.
*   **Benefit**: Reduces manual HR burden for Vendor Admins.

### 1.2 Automated Invoice Generation
*   **Current State**: Order summary visible.
*   **Goal**: Auto-generate GST-compliant PDF invoices on `PAYMENT_CONFIRMED`.
*   - **Benefit**: Essential for corporate finance audit trails.

### 1.3 Inventory Alert System (Push)
*   **Goal**: Webhook/Email alerts to Vendor Employees when stock drops below the `low_stock_threshold` defined in `product_stock`.
*   **Benefit**: Prevents overselling and improves CSAT.

### 1.4 Audit Trail System (Visual)
*   **Goal**: An Admin-only timeline view for every entity (Product, Order, User) showing exactly who changed what value at what time.
*   **Benefit**: Compliance (SOC2/GDPR) and non-repudiation.

## 2. Operational Enhancements

### 2.1 Multi-Currency Support (FX Engine)
*   **Goal**: Integration with an FX provider (e.g., Fixer.io) to support dynamic pricing for Middle East and SE Asia expansion.
*   **Benefit**: Opens the platform to international corporate gifting.

### 2.2 SLA Tracking Logic
*   **Goal**: Measure "Time to Dispatch" against Vendor-specific SLAs. Highlight red-flag orders in the Admin dashboard.
*   **Benefit**: Guarantees quality of service for platform vendors.

### 2.3 Shipment Tracking (Direct API)
*   **Goal**: Real-time map-tracking of shipments using AfterShip or Shiprocket APIs instead of just a tracking number.
*   **Benefit**: Premium user experience for end-employees.

## 3. Scalability & Tech Debt

### 3.1 Media Optimizer (Auto-WebP)
*   **Goal**: Move Image processing to a Lambda/Background worker to convert all uploads to WebP/AVIF automatically.
*   **Benefit**: Faster mobile load times and reduced bandwidth costs.

### 3.2 Database Indexing Audit
*   **Goal**: Perform an EXPLAIN ANALYZE on top 20 slow queries to identify missing composite indexes as data grows past 1M records.

### 3.3 Background Job Observability
*   **Goal**: Implement Dashboard for Celery/Redis to monitor bulk CSV uploads and point allocation worker health.
