# Admin Module - Enterprise Analysis

## 1. Module Purpose
The central nervous system of BigWish. It provides full control over the platform's multi-tenant ecosystem, financial oversight, and global configurations.

*   **Real World Example**: A BigWish platform manager onboarding a new corporate client like "Google India" and setting up their exclusive branded portal.

## 2. User Flow Diagram Explanation (Text)
1.  **Auth**: Admin logs in via MFA.
2.  **Dashboard**: Views system-wide metrics (Revenue, Active Tenants, Pending Customizations).
3.  **Tenant Management**: Creates/Approves Brand Stores.
4.  **Catalog Management**: Defines products, categories, and customization zones.
5.  **Financials**: Audits payment webhooks and approves large wallet top-ups.
6.  **Content**: Updates banners, blogs, and case studies for the public site.

## 3. Dashboard Metrics
*   **GMV (Gross Merchandise Value)**: 24h, 7d, 30d.
*   **Tenant Health**: Active vs Inactive Brand Stores.
*   **Operations Queue**: Number of modifications awaiting proof approval.
*   **Inventory Alerts**: SKUs below threshold across all warehouses.

## 4. Special Analysis: Product Creation Workflow (4-Section System)

The "Builder" is a high-complexity wizard designed to capture enterprise-grade product data.

1.  **Section 1: Core Identity**: SKU, Slug, Taxonomy, Base Pricing, Tax Slabs (GST).
2.  **Section 2: Technical Specifications**: Dynamic key-value pairs for different product types (e.g., Electronics vs Apparel).
3.  **Section 3: Customization Mapping**: Definitions of `BrandingAreas`. This is where coordinates and pricing impact for customization are set.
4.  **Section 4: Media & Variants**: Multi-image uploader with color-primary mapping.

## 5. Major Features
*   **Theme Builder**: Drag-and-drop toolkit to bundle products into "Welcome Kits" or "Holiday Bundles".
*   **Voucher Issuance Engine**: Manual override to grant points for platform credits or marketing.
*   **Banner Scheduling**: Set "Start" and "End" dates for promotional assets to auto-publish/unpublish.
*   **RBAC Controller**: Manage "Sub-Admins" with restricted access (e.g., Support Staff vs Content Manager).

## 6. Security & Audit
*   **Data Ownership**: Admins own all system-wide data but are restricted from viewing raw user passwords.
*   **Audit Requirements**: Every single change in `System Config` or `Order Status` must record the Admin ID, Timestamp, and IP Address.
*   **Security Concerns**: Token hijacking and privilege escalation from Sub-Admin to Super-Admin.

## 7. Future Scalability
*   **Multi-Region Support**: Transitioning database partitioning by geographic region for latency optimization.
*   **AI Content Assistant**: Automated generation of product descriptions and SEO metadata.
