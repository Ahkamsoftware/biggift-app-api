# Database Design - BigWish Platform

## 1. High-Level Entity Relationship

The BigWish database is designed for high relational integrity, multi-tenancy, and exhaustive audit trails. 

### 1.1 Core Entity List

| Entity | Description | Responsibility |
| :--- | :--- | :--- |
| **User** | Central identity entity. | Auth, Profiles, RBAC linking. |
| **Role / Permission** | Definition of RBAC rules. | Access control. |
| **Vendor (Brand Store)** | Tenant entity for corporate clients. | Billing, Catalog scoping. |
| **Product** | Base item entity (L1/L2 categorization). | Catalog management. |
| **ProductVariant** | SKU-level data (Color, Size). | Inventory, Pricing offset. |
| **BrandingArea** | Customization "zones" on a product. | Customization rules. |
| **Customization** | Order-specific branding data. | Personalization, Proofing. |
| **VisualProof** | Server-rendered image of customization. | Approval workflow. |
| **Wallet** | Virtual point container. | Funds management. |
| **LedgerEntry** | Immutable transaction record. | Financial integrity. |
| **Order / OrderItem** | Purchase transactions. | Fulfillment, Revenue. |
| **Theme (Kit)** | Bundle of multiple products. | Experience gifting. |

### 1.2 Relationship Mapping (Conceptual)

```mermaid
erDiagram
    USER ||--o{ USER_ROLE : has
    ROLE ||--o{ USER_ROLE : assigned_to
    VENDOR ||--o{ USER : manages
    VENDOR ||--o{ PRODUCT : curates
    PRODUCT ||--|{ PRODUCT_VARIANT : has
    PRODUCT ||--o{ BRANDING_AREA : defines
    ORDER ||--|{ ORDER_ITEM : contains
    ORDER_ITEM ||--o{ CUSTOMIZATION : branded_by
    CUSTOMIZATION ||--|{ VISUAL_PROOF : verified_by
    WALLET ||--|{ LEDGER_ENTRY : contains
    VENDOR ||--|| WALLET : owns
    USER ||--|| WALLET : owns
```

## 2. Domain Specific Schema Design

### 2.1 Multi-Role User Design
*   **User Hierarchy**: All personas (Super Admin, Vendor Admin, Employee, User) reside in a single `users` table to simplify authentication.
*   **Discriminator**: `user_type` enum handles logical branching.
*   **RBAC**: A standard Join Table `user_roles` links to granular permissions.

### 2.2 Brand Store Structure
*   **Tenant Isolation**: Every `Vendor` has a unique ID. 
*   **Domain Mapping**: Supports custom subdomains (e.g., `client-a.bigwish.com`).
*   **Client Configuration**: JSON `settings` blob stores UI themes, logos, and feature toggles per client.

### 2.3 Product & Customization Mapping
*   **One-to-Many**: One product can have multiple `BrandingAreas` (e.g., Front Print, Sleeve Print).
*   **Immutability**: `Customization` records are linked to a specific `OrderItem`. If a user re-orders, a new `Customization` record is cloned to preserve history.

### 2.4 Theme / Kit Mapping
*   **Composition**: A `Theme` is a container that links to N `Products`.
*   **Wizard State**: `ThemeBuilder` uses a JSON progress tracker to allow admins to save partial kit definitions.

### 2.5 Wallet & Ledger
*   **No Balance Column**: `Wallet` table stores only meta-data (Status, Type, Owner). 
*   **Ledger**: `LedgerEntry` stores `amount`, `type` (Credit/Debit), `reference_id` (Order/Topup), and a cryptographic hash for integrity.

## 3. Performance & Integrity

*   **Soft Deletes**: Critical entities (Products, Vendors, Users) use the `deleted_at` timestamp rather than physical deletion.
*   **Foreign Key Constraints**: Strict `RESTRICT` on deletions for entities with financial data (Orders, Wallets).
*   **Partial Indexes**: Uses PostgreSQL partial indexes on `active` products to keep lookup tables small.
*   **JSONB Utilization**: For non-relational metadata (SEO, Attributes) to allow Schema-on-Read flexibility.
