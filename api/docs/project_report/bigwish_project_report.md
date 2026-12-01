# BigWish Platform - Detailed Technical Project Report

**Product Name**: BigWish  
**Type**: Corporate Gifting & E-commerce Platform (Monolithic)  
**Role**: System Architect & Full Stack Developer  
**Date**: 2026-01-26

---

## 1. Executive Summary

BigWish is a monolithic corporate gifting application designed to serve four distinct personas: **Platform Admins**, **Vendor Admins** (Brand Stores), **Vendor Employees**, and **Normal Users**. The system differentiates itself with robust **Product Customization** features, a **Wallet/Voucher System** for corporate employees, and a comprehensive **CMS** for content marketing.

**Technology Stack**:
*   **Backend**: Python (FastAPI) - Performance, Async Support, Type Safety.
*   **Frontend**: React.js - Component-based UI, Rich Interactions.
*   **Database**: PostgreSQL - Relational Data, Complex Queries.
*   **Cache**: Redis - Session storage, Caching, Rate Limiting.

---

## 2. Core Architecture & Standards

### 2.1 Monolithic Service Structure
Reflecting the monolithic requirement, the application will be structured as a modular monolith. All modules (`users`, `products`, `orders`, `content`) reside in the same deployed service but maintain strict logical boundaries to allow future decoupling if needed.

### 2.2 Reusable API Standard (Global)
All `Get List` endpoints across the platform will adhere to a unified standard for **Search, Pagination, Filtering, and Sorting**.

**Standard Request Structure**:
*   `page` (int, default=1): Page number.
*   `page_size` (int, default=20): Items per page.
*   `search` (string, optional): Global search term (applied to name, email, etc.).
*   `sort_by` (string, optional): Field name (e.g., `created_at`).
*   `sort_order` (enum: `asc`, `desc`).
*   `filters` (JSON/Dict, optional): Field-specific filters (e.g., `{"status": "active", "price_min": 100}`).

**Standard Response Structure**:
```json
{
  "data": [...],
  "meta": {
    "total_count": 150,
    "total_pages": 8,
    "current_page": 1,
    "page_size": 20
  }
}
```

### 2.3 Global Authentication
*   **Flows**: Login, Forgot Password (OTP via Email), Verify OTP, Reset Password.
*   **2FA**: Optional Time-based OTP (TOTP) for Admins/Vendor Admins.
*   **Session**: JWT (Access Token + Refresh Token) with secure HttpOnly cookies.

---

## 3. Module Breakdown & Real Examples

### 3.1 🛡️ ADMIN MODULE (Super & Sub-Admin)
**Goal**: Complete platform control, orchestration of vendors, and content management.

#### 3.1.1 Sub-Admin & Role Management (RBAC)
*   **Real Example**: A "Content Manager" sub-admin who can ONLY access the **CMS Module** (Blogs, Banners) but cannot see **Financial Reports** or **User Lists**.
*   **Features**:
    *   **Create Sub-Admin**: Invite via email, assign initial role.
    *   **Permission Matrix**: Granular checkboxes (e.g., `PRODUCT:VIEW`, `PRODUCT:EDIT`, `ORDER:DELETE`).
    *   **Module scoping**: Assign user to specific module sections.

#### 3.1.2 Product Management (The Builder)
A 4-step wizard for creating complex customizable products.
*   **Step 1: Basic Details**: Name, Price, GST, Category/Sub-Category, Colors (Multi-select), Sizes.
*   **Step 2: Description**: SEO Meta, Specifications table (Key-Value), Rich Text Description.
*   **Step 3: Media**:
    *   *Scenario A (Random)*: Upload generic images.
    *   *Scenario B (Color-mapped)*: Upload Red T-Shirt images mapped to "Red" variant.
*   **Step 4: Branding Area (Customization)**:
    *   Define "zones" on the product.
    *   *Example*: "Left Chest Logo" (Cost: +$50), "Back Text" (Cost: +$20), "Sleeve" (Free).

#### 3.1.3 Brand Store Lifecycle (Request -> Onboarding)
*   **Inbound**: Public "Partner with Us" form (Company Name, Contact, Logo).
*   **Processing**: Admin views "Brand Store Requests" list.
*   **Action**: Approve (Triggers Vendor Admin Creation) or Reject.
*   **Management**: View Active Clients, Drill-down to employee lists and order history.

#### 3.1.4 Content Management System (CMS)
*   **Types**: Banners, Blogs, Case Studies, Catalogues.
*   **Workflow**: Creates as `DRAFT`. Must satisfy all fields (SEO, Images, Content) to `PUBLISH`.
*   **Catalogue Feature**: Gated download. Users must provide Name/Email/Phone to download. Data flows to "Enquiries" -> "Catalogue Downloader" tab.

---

### 3.2 🏢 VENDOR ADMIN MODULE (Brand Store)
**Goal**: Manage corporate gifting for their specific company/employees.

#### 3.2.1 Dashboard & Metrics
*   **Key Data**: Total Employees, Voucher Balance (Distributed vs Used), Active Orders.

#### 3.2.2 Employee Management
*   **Single Add**: Form entry.
*   **Bulk Upload**: CSV Processing (Background Job).
    *   *Validation*: Check for duplicate emails, invalid phone numbers.
    *   *Error Handling*: Return "Error CSV" with specific line failures.
*   **Employee List**: Rich table with status (Active/Inactive), Department, Points Balance.

#### 3.2.3 Voucher System (The Corporate Currency)
*   **Purchase**: Vendor buys "Biggy Points" from Platform Admin (Offline/Online payment).
*   **Distribution**:
    *   *Scenario*: Active "Diwali Bonus". Select All Employees -> Allocate 5000 Points.
    *   *Scenario*: "Performer of Month". Select Specific User -> Allocate 1000 Points.
*   **Tracker**: Audit trail of who received what and when.

#### 3.2.4 Product Customization Requests
*   **Flow**: Vendor requests a specialized item (e.g., "Need 500 branded Bluetooth speakers").
*   **Inputs**: Description, Budget, Reference Images (Max 5, 10MB limit).
*   **Status**: Pending -> Approved (Admin quotes price) -> Ordered.

---

### 3.3 🧑‍💼 VENDOR USER (Employee)
**Goal**: Redeem corporate points for products.

#### 3.3.1 Wallet & Top-up
*   **Balance**: View Biggy Points.
*   **Top-up**: Payment Gateway integration to add personal funds if points are insufficient.
*   **Transaction History**: `+500 (Bonus)`, `-200 (Order #123)`, `+100 (Personal Top-up)`.

#### 3.3.2 Vendor-Specific Catalog
*   **Isolation**: Employees only see products curated/approved for their company (if applicable) or strict filtering based on Vendor Admin settings.

---

### 3.4 👤 NORMAL USER (B2C)
**Goal**: Standard E-commerce experience.

#### 3.4.1 Discovery & Customization
*   **Browsing**: Categories, Themes (Women's Day, Birthday).
*   **Customization UI**: Frontend tool to upload logo/text onto the "Branding Areas" defined by Admin.

#### 3.4.2 Content Consumption
*   **Blogs/Case Studies**: Read access.
*   **Catalogue**: Lead generation form to unlock PDF download.

---

## 4. Workflows Deep Dive

### 4.1 "Sub-Admin" Implementation Strategy
1.  **Entity**: `User` table has `is_superuser` and `is_staff`.
2.  **RBAC Tables**: `Role`, `Permission`, `UserRole`.
3.  **Middleware**: `Depeneds(require_permission('ORDER_VIEW'))`.
4.  **UI**: Admin Panel -> Settings -> Roles. "Create Role" -> Check boxes for "Orders", "Users", "CMS".

### 4.2 "Brand Store Request" Workflow
1.  **Public Endpoint**: `POST /api/v1/public/brand-store-request`.
    *   Payload: Company Details, Contact Person.
2.  **Admin Endpoint**: `GET /api/v1/admin/brand-store-requests`.
    *   Status: `PENDING`, `APPROVED`, `REJECTED`.
3.  **Approval Action**: `POST /api/v1/admin/brand-store-requests/{id}/approve`.
    *   **System Action**:
        1.  Create `Vendor` entity.
        2.  Create `User` (UserType=VENDOR_ADMIN) with random password.
        3.  Trigger "Welcome Email" to Vendor Admin with credentials.

---

## 5. Security & Configuration Controllers

*   **Security Controller**:
    *   Configurable Policies: Max Login Attempts (5), Lockout Time (15m), Password Complexity Regex.
*   **Profile Controller**:
    *   Universal endpoint `/api/v1/users/me` for all users to manage bio, avatar, and password.

---
