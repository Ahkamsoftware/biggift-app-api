# Model Relationship Matrix - BIGWISH Technical Audit

## 1. Parent-Child Hierarchies (1:N)
| Parent Model | Child Model | Relationship Type | Required FK | Cascade Rules | Risk Notes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **User** | **AdminProfile** | 1:1 | user_id | ALL, DELETE-ORPHAN | Profiles must exist for all active users. |
| **Vendor** | **Product** | 1:N | vendor_id | NULLIFY | Vendor deletion should not orphan public products. |
| **Order** | **OrderItem** | 1:N | order_id | ALL, DELETE-ORPHAN | Order cannot exist without at least 1 item. |
| **Theme** | **ThemeProduct** | 1:N | theme_id | ALL, DELETE-ORPHAN | Orphaned theme products lead to dead UI tiles. |
| **Customization**| **VisualProof** | 1:N | customization_id| RESTRICT | Proofs are legal records; NEVER delete. |
| **Kit** | **KitItem** | 1:N | kit_id | ALL, DELETE-ORPHAN | Snapshot integrity is critical for fulfillment. |

## 2. Many-to-Many Mappings (N:M)
| Left Model | Right Model | Join Table | FK A | FK B | Purpose |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **User** | **Role** | **user_roles** | user_id | role_id | Role assignment (expires_at supported). |
| **Role** | **Permission** | **role_permissions**| role_id | permission_id | Permission set compilation. |
| **Content** | **Media** | **cms_content_media**| content_id | media_id | Gallery/Featured image attachment. |
| **Theme** | **Product** | **theme_products** | theme_id | product_id | Curated catalog sets. |

## 3. Financial & Legal Snapshots
| Model | Snapshot Source | Snapshot Fields | Integrity Rule |
| :--- | :--- | :--- | :--- |
| **OrderItem** | **Product** | name, sku, price | IMMUTABLE after Order.PAYMENT_CONFIRMED. |
| **Kit** | **Theme** | title, description | IMMUTABLE after Order.SUBMITTED. |
| **KitItem** | **Product** | variant_name, price | MUST match OrderItem snapshot if shared. |
| **VisualProof** | **Customization** | content, placement | HASH-LOCKED after generation. |

## 4. Multi-Tenant Isolation (P0 Risk)
| Root Tenant | Isolated Models | Enforcement Level | FK Dependency |
| :--- | :--- | :--- | :--- |
| **Vendor** | **Wallet**, **EmployeeProfile**, **Order**, **Theme**, **Product** | **HARD** | vendor_id is MANDATORY and RESTRICTED. |

> [!WARNING]
> Circular Dependency Risk: `User` -> `UserRole` -> `Role` -> `User` (via created_by_id).
> Cascade Delete Risk: Deleting a `Vendor` triggers cascade on `Wallets`, which could erase financial ledger history unless `RESTRICT` is strictly applied (checked: Wallets use `ondelete="RESTRICT"`).
