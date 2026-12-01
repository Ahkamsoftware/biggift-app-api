# Vendor Admin Module - Enterprise Analysis

## 1. Module Purpose
The self-service portal for corporate clients (Tenants). It allows HR and Engagement managers to manage their branded store and distribute employee rewards.

*   **Real World Example**: An HR Manager at "Infosys" logging in to distribute 5,000 Biggy Points to 10,000 employees for the annual gift program.

## 2. User Flow Diagram Explanation (Text)
1.  **Identity**: Enters the vendor-specific subdomain.
2.  **Onboarding**: Uploads corporate logos and sets primary brand colors.
3.  **Employee Sync**: Uploads employee list via CSV or integrates with HRMS.
4.  **Wallet Management**: Checks company balance, requests top-up from BigWish Admin.
5.  **Allocations**: Selects employees and triggers point distribution.
6.  **Insights**: Reviews which products were popular among their team.

## 3. Dashboard Metrics
*   **Engagement Rate**: Percentage of employees who redeemed their points.
*   **Wallet Burn Rate**: Estimated time until points run out based on current ordering trends.
*   **Redemption Heatmap**: Most popular categories within the corporate catalog.

## 4. Role Permission Engine (Vendor Scope)
Vendor Admins can create "Vendor Employees" with specific dashboard access:
*   **Manager Role**: Can distribute points and manage employees.
*   **Finance Role**: Restricted to invoice downloads and balance checks.
*   **Viewer Role**: Only views reports.

## 5. Hidden Logic Requirements
*   **Partial Credit Recovery**: If an employee leaves the company, the Vendor Admin can "Recycle" unused points back to the company master wallet (if within the grace period).
*   **Budget Guardrails**: Prevent allocations that exceed the current master wallet balance.

## 6. Security & Privacy
*   **Data Ownership Model**: The Vendor owns their employee data. Platform Admins cannot use this data for cross-platform marketing without explicit consent.
*   **Tenant Isolation**: Database queries use strict `WHERE vendor_id = user.vendor_id` filters enforced at the ORM layer.

## 7. Future Scalability
*   **HRMS Integration**: Native connectors for Workday, BambooHR, and SAP SuccessFactors.
*   **Automated Rewards**: Trigger point allocations based on milestones (Birthdays, Work Anniversaries).
