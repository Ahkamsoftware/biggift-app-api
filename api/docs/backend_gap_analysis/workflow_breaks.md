# Workflow Break Analysis - Tech Audit Report

## 1. Brand Store Approval Workflow
*   **Workflow**: New Corporate Onboarding
*   **Missing Step**: Automated User Account Creation for Vendor Admin.
*   **Frontend Action**: Clicking "Approve" on a `BrandStoreRequest`.
*   **Backend Needed**: The frontend logs "Approving request" but does not call a dedicated onboarding service that links the approved request to a permanent `Vendor` record and sends credentials via `app/core/smtp_service.py`.
*   **Status**: BREAK (Process stalls after UI approval).

## 2. Product Fulfillment Workflow
*   **Workflow**: Order to Warehouse
*   **Missing Step**: SKU-Mapping to Vendor Inventory.
*   **Frontend Action**: Admin marks a platform order as "Processing".
*   **Backend Needed**: Automatic deduction of stock from the specific `VendorVariant` associated with the order. Currently, `app/orders/models.py` does not have a direct link to trigger stock adjustment in `app/products/admin_service.py` upon state change.
*   **Status**: BREAK (Inventory counts will drift).

## 3. Customization Proof Workflow
*   **Workflow**: Visual Proof Approval
*   **Missing Step**: Asynchronous Render Task Trigger.
*   **Frontend Action**: Admin approves a customization request.
*   **Backend Needed**: Triggering a `VisualProofService.generate_proof(customization_id)` task. Frontend assumes the proof is ready, but the backend lacks the Celery/Background task integration for the heavy rendering required.
*   **Status**: BREAK (Admin sees "Generating..." indefinitely).

## 4. Bulk Data Migration Workflow
*   **Workflow**: Mass Employee Allocation
*   **Missing Step**: Multi-tenant Data Isolation Check.
*   **Frontend Action**: Uploading an Excel file of 10,000 employees.
*   **Backend Needed**: A validation layer that ensuring every employee in the file belongs to the tenant ID of the currently managed Brand Store. Currently, the `rbacApi.createVendorEmployee` is called in a loop (INEFFICIENT) and lacks a bulk-validating service.
*   **Status**: WORKFLOW STALL (Loop timeout on large files).

## 5. Content De-listing Workflow
*   **Workflow**: Catalog Hygiene
*   **Missing Step**: URL Redirect Management.
*   **Frontend Action**: Archiving a category or product.
*   **Backend Needed**: Auto-prompting or auto-creating a `UrlRedirect` entry in the backend to point users to the next best alternative.
*   **Status**: SEO BREAK (Broken links for external users).
