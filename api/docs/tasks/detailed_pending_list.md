# BigWish Modular Pending List

This document outlines the remaining development work for the BigWish platform, categorized by module and user persona. It assumes a monolithic service architecture using FastAPI as the backend.

---

## 🏗️ 1. Platform-Wide / Core Pending
*   **[x] Dynamic Settings Store**: Implement a database-backed settings table to allow Admin to edit `SMTP`, `Platform Info`, and `Security Policies` without code changes.
*   **[x] Global List Standard**: Audit all `GET` endpoints to ensure they strictly implement the `search`, `pagination`, `filter`, and `sort` middleware/standard.
*   **[x] Admin Security**: Implement **2FA (TOTP)** for Admin and Vendor Admin logins.

---

## 🛡️ 2. Admin Module (Super & Sub-Admin)

### Dashboard & Metrics
*   **[x] Real-time Aggregation**: Connect the `analytics` module to the dashboard to show:
    *   Total Users, Active Products, Brand Store count, Revenue.
    *   Pending Tasks List (e.g., product approvals, brand store requests).
    *   Top Products (by order count).

### Role & Sub-Admin Management
*   **[x] Sub-Admin Module Mapping**: API to assign a user to specific modules (e.g., *only* CMS or *only* Orders).
*   **[x] Permission Matrix UI Support**: Endpoint to list all available modules and atomic permissions for the Role Builder.

### Product Management (The 4-Section Workflow)
*   **[x] Product Wizard Service**: Implementation of the 4-step logic:
    1.  **Basic Details**: Mapping multiselect colors/sizes.
    2.  **Description**: Metadata & SQL Specifications table handling.
    3.  **Media**: Logic for "Color-based" vs "Random" image upload.
    4.  **Branding Area**: Visual zone definition (mapping price impact to `BrandingArea` table).
*   **[x] Draft/Publish Logic**: Ensure a product can only be `PUBLISHED` if all 4 sections are 100% complete.

### Brand Store (Vendor Control)
*   **[x] Brand Store Request Model**: Create a dedicated model for inbound Brand Store requests from the public site.
*   **[x] Onboarding Automation**: Approve request -> Auto-create Vendor + Vendor Admin Profile + Trigger Email.

### Content Management (CMS)
*   **[x] Banner Analytics**: Implement tracking logic to count clicks on specific banners.
*   **[x] Case Studies & Blogs**: Implement the multi-section post logic (Images + Features + SEO).
*   **[x] Gated Catalogue**: Link `Lead` capture form to the Catalogue PDF direct download.

### Order Management
*   **[x] Status Workflow**: Implementation of `EXTEND_DELIVERY_DATE` and granular status updates for custom orders.

---

## 🏢 3. Vendor Admin Module (Brand Store)

### Employee Management
*   **[x] CSV Bulk Upload**: Robust background worker to process large employee datasets with validation logging.
*   **[x] Employee Wallet History**: Individual view showing current balance, total received, and total spent.

### Voucher & Biggy Points
*   **[ ] Bulk Purchase Flow**: Integration with Admin to "Buy" points (Wallet top-up for corporate account).
*   **[x] Distribution Logic**: Select "All" or "Individual" employees and allocate points with an audit trail in `Ledger`.

### Workspace Control
*   **[ ] Product Curation**: Interface for Vendor Admin to select which "Admin Products" are visible to their employees.

---

## 🧑‍💼 4. Vendor User (Employee)

### Wallet & Shopping
*   **[ ] Biggy Points Checkout**: Ensure the cart can execute checkout using wallet points as the primary payment.
*   **[ ] Personal Points Top-up**: Razorpay integration for employees to add personal funds to their Biggy points wallet.

### Profile & Orders
*   **[ ] Department & Designation**: Ensure these fields are captured and editable in the employee profile.
*   **[ ] Default Address**: Logic to toggle "Default" between multiple office/home addresses.

---

## 👤 5. Normal User (B2C)

### Product Experience
*   **[ ] Customization Interface**: Frontend-to-Backend bridge to pass user-uploaded logos/text to the `Customization` model.
*   **[ ] Variant Selection**: Robust color/size variant selection logic that updates the price dynamically in the UI.

### Leads & Conversion
*   **[ ] Newsletter & Contact Form**: Connect the public forms to the `Lead` and `Enquiry` modules in the CMS.

---

## 🧪 6. Missing Feature Checklist (Report Gap)
*   **[x] SMTP Config Controller**: Endpoint for Admin to update Mailgun/Resend/SMTP keys.
*   **[x] Maintenance Mode**: Logic in `SecurityHeadersMiddleware` to block traffic if `PlatformConfig.maintenance_mode` is True.
*   **[ ] Auto-Backup Scheduler**: Script to trigger Postgres dumps to S3 based on `backup_frequency`.
