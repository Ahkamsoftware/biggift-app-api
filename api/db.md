# Backend Database Model Documentation

## 1. High-Level Architecture

The `dev_biggift` backend uses a **Multi-Tenant** architecture with a strict separation between **Identity** (User) and **Business Context** (Profile).

### Key Concepts
*   **Identity vs Profile**: `User` table stores *authentication* (email, password), while `*Profile` tables store *authorization and context* (names, vendor association, settings).
*   **Multi-Tenancy**: `Vendor` is a first-class entity. Data for vendors (products, orders, employees) is strictly isolated using `vendor_id`.
*   **RBAC**: Role-Based Access Control is implemented via `User` -> `UserRole` -> `Role` -> `RolePermission`.

---

## 2. Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    %% Core Identity
    User ||--|| AdminProfile : "has (if admin)"
    User ||--|| VendorProfile : "has (if vendor admin)"
    User ||--|| EmployeeProfile : "has (if employee)"
    User ||--|| UserProfile : "has (if normal user)"
    User ||--o{ UserRole : "assigned"
    User ||--o{ RefreshToken : "has"
    User ||--o{ OTP : "receives"

    %% RBAC
    UserRole }|--|| Role : "grants"
    Role }|--|| RolePermission : "contains"
    RolePermission }|--|| Permission : "defines"

    %% Multi-Tenancy
    Vendor ||--o{ VendorProfile : "managed by"
    Vendor ||--o{ EmployeeProfile : "employs"
    Vendor ||--o{ Product : "sells"
    Vendor ||--o{ Order : "fulfills"

    %% Business Entities
    Product ||--o{ ProductVariant : "has"
    Product ||--o{ OrderItem : "in"
    Order ||--o{ OrderItem : "contains"
    Order }|--|| User : "placed by"

    %% Profiles
    AdminProfile {
        int id
        int user_id
        string display_name
    }
    VendorProfile {
        int id
        int user_id
        int vendor_id
        bool is_verified
    }
    EmployeeProfile {
        int id
        int user_id
        int vendor_id
        string job_title
    }
    UserProfile {
        int id
        int user_id
        int loyalty_points
    }
    Vendor {
        int id
        string company_name
        string status
        string subscription_tier
    }
```

---

## 3. Core Models & User Types

The system supports 5 distinct user types, defined in the `UserType` enum. Each type requires a specific Profile.

| User Type | Profile Model | Role Scope | Description |
| :--- | :--- | :--- | :--- |
| `SUPER_ADMIN` | `AdminProfile` | `ADMIN` / `GLOBAL` | Platform owner. Full access to everything. |
| `ADMIN` | `AdminProfile` | `ADMIN` | Platform administrator (e.g., support, ops). |
| `VENDOR_ADMIN` | `VendorProfile` | `VENDOR` | Tenant owner. Manages ONE vendor entity. |
| `VENDOR_EMPLOYEE` | `EmployeeProfile` | `VENDOR` | Staff working for a specific vendor. |
| `NORMAL_USER` | `UserProfile` | `GLOBAL` | End-customer (B2C or B2B buyer). |

---

## 4. Examples: Creating Users

Below are JSON examples representing the data structure needed to create these users and their profiles.

### 4.1. Super Admin (Platform Owner)
**Context**: Created via script or initial seed.
```json
// User Table
{
  "email": "owner@platform.com",
  "password_hash": "hashed_secret...",
  "user_type": "SUPER_ADMIN",
  "is_superuser": true,
  "status": "ACTIVE"
}

// AdminProfile Table
{
  "user_id": 1,
  "display_name": "System Owner",
  "title": "CTO",
  "department": "Engineering"
}
```

### 4.2. Vendor Admin (Tenant Owner)
**Context**: A new brand "Nike" signs up. We create the Vendor *first*, then the Admin User.
```json
// Vendor Table (Created First)
{
  "id": 101,
  "company_name": "Nike India",
  "slug": "nike-india",
  "status": "active",
  "subscription_tier": "gold"
}

// User Table
{
  "email": "admin@nike.com",
  "user_type": "VENDOR_ADMIN",
  "status": "ACTIVE"
}

// VendorProfile Table
{
  "user_id": 2,
  "vendor_id": 101, // Linked to the Vendor
  "display_name": "Nike Manager",
  "is_verified": true
}
```

### 4.3. Vendor Employee (Staff)
**Context**: "Nike" hires a store manager.
```json
// User Table
{
  "email": "staff@nike.com",
  "user_type": "VENDOR_EMPLOYEE",
  "status": "ACTIVE"
}

// EmployeeProfile Table
{
  "user_id": 3,
  "vendor_id": 101, // Must match the Vendor Admin's vendor_id
  "full_name": "Rahul Staff",
  "job_title": "Store Manager",
  "employee_id": "EMP-001"
}
```

### 4.4. Normal User (Customer)
**Context**: A customer signs up to buy gifts.
```json
// User Table
{
  "email": "buyer@gmail.com",
  "user_type": "NORMAL_USER",
  "status": "ACTIVE"
}

// UserProfile Table
{
  "user_id": 4,
  "full_name": "Aditi Buyer",
  "phone_number": "+919876543210",
  "loyalty_points": 0
}
```

---

## 5. Module Summaries

### Auth & RBAC (`app/auth`, `app/rbac`)
*   **User**: Central identity.
*   **Role**: Collections of permissions (e.g., "Order Manager").
*   **Permission**: Granular actions (e.g., `orders:view`, `products:edit`).
*   **AuditLog**: Records *every* sensitive action for security.

### Vendors (`app/vendors`)
*   **Vendor**: The "Tenant". Isolates data.
*   **BrandStoreRequest**: Public requests to become a vendor.
*   **VendorCuration**: specific product selections available to this vendor's employees/store.

### Products (`app/products`)
*   **Category/Subcategory**: Hierarchy.
*   **Product**: Main entity. Can be Platform-owned (`vendor_id=None`) or Vendor-owned.
*   **ProductVariant**: SKUs (Size/Color).
*   **ProductStock**: Inventory levels per variant.

### Orders (`app/orders`)
*   **Order**: The transaction.
    *   Linked to `User` (buyer).
    *   Linked to `Vendor` (seller) if applicable.
*   **OrderStateHistory**: Immutable audit trail of status changes (Draft -> Paid -> Shipped).
*   **OrderItem**: Snapshot of product data at time of purchase.

### Profiles (`app/profiles`)
*   Contains the `*Profile` models acting as extensions to the `User` table.
