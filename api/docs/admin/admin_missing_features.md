# Admin Missing Features - BigWish Platform Roadmap

To reach "Enterprise Grade" status for 100k+ users, the Admin Module requires several key functional expansions.

## 1. Audit & Compliance
*   **Visual Change History**: While `SecurityAuditLog` exists, a visual "Revision History" for Products and Themes is missing. 
    *   *Need*: A "Who changed what" timeline to revert accidental price/inventory changes.
*   **Approval Chains (Multi-Signer)**: High-value actions (e.g., allocating > 100k Biggy Points) should require approval from **two** independent super-admins.

## 2. Inventory & Logistics
*   **Inventory Alert System**: A dedicated dashboard for "Stock Health" across all vendors.
    *   *Need*: Push notifications (System Alerts) when a SKU is in "Backorder" status.
*   **Vendor SLA Monitoring**: tracking the time taken by vendors to shift orders from `PROCESSING` to `DISPATCHED`.
    *   *Need*: Leaderboards or "Flagged Vendors" list based on late shipment rates.

## 3. Product & Catalog
*   **Product Versioning**: The ability to "Cloning" a product with its customization areas and media mapping to create similar items quickly. 
    *   *Need*: Reduces manual entry for brands with 50+ similar products.
*   **Automated SEO Optimizer**: A tool within the Product Wizard to suggest meta titles/descriptions based on content density.

## 4. Operational Excellence
*   **SMTP Sandbox**: A "Test Email" feature in the SMTP configuration to verify settings before saving.
*   **Cache Clear (Granular)**: A tool to clear specific cache keys (e.g., "Clear all Product Cache") without wiping the entire Redis session store.
*   **Database Backup Status**: A visual indicator showing the time and success/fail of the last automated DB snapshot.

## 5. Analytics & Dashboarding
*   **Cohort Analysis**: Tracking distribution vs redemption time for vouchers (e.g., "Employees at Google redemption 80% points within 10 days").
*   **Heatmaps**: Identifying geographical clusters of orders for logistic planning.
