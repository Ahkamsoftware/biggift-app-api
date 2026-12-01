# Model Mapping Validation - BIGWISH Technical Audit

## 1. Schema vs Model Synchronization
| Mapping Type | Validated Fields | Potential Mapping Issues | Suggested Improvements |
| :--- | :--- | :--- | :--- |
| **User -> UserResponse** | id, email, type, roles | Password hash leak risk. | Ensure `password_hash` is **Excluded** in all Public Schemas. |
| **Product -> ProductRead** | price, availability, specs | `Decimal` to `Float` rounding errors in JSON. | Use `pydantic.types.DecimalSerialized` or custom encoder. |
| **Order -> OrderResponse**| total, items, tax | Sum mismatch if line items change. | Add a `@validator` to re-check `total == sum(items.total)`. |
| **Customization -> Render**| placement_data, logo_path | Nullable logo_path on TEXT types. | Use Union types for text-only vs logo-only customization. |

## 2. Enum Integrity Checks
- **OrderStatus**: Correct transitions enforced (`DRAFT` -> `SUBMITTED` -> `PENDING_PAYMENT`).
- **UserType**: Strict split between `PLATFORM` (Admin) and `VENDOR` roles.
- **WalletType**: Isolation between `SYSTEM`, `VENDOR`, and `EMPLOYEE` pools.

## 3. Nullability & Constraint Gaps
*   **Missing Index**: `OrderItem(product_sku)` - Required for analytics reports.
*   **Missing Unique**: `Subcategory(category_id, name)` - Prevents duplicate names in the same parent.
*   **Soft Delete GAP**: `Content` and `Product` use `is_active` (Boolean) instead of a proper `deleted_at` (Timestamp). This makes point-in-time audits difficult.

## 4. Field Size Constraints
*   **Vulnerability**: `Vendor.company_name` (200) vs `BrandStoreRequest.company_name` (200). Size match is good, but `slug` (100) might truncate longer names.
*   **Vulnerability**: `Address.line1` (255) - Might be too short for some international corporate addresses.

## 5. Suggested Mapping Refactors
1.  **Unified Metadata**: Move `extra_data` (JSON) and `seo_metadata` into a common `HasMetadata` Mixin to standardize storage.
2.  **Audit Columns**: Ensure all models inherit from an `AuditMixin` (created_at, updated_at, created_by) rather than manual field definition.
