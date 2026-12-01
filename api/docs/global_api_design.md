# Global API Design - BigWish Platform

## 1. Unified Request/Response Patterns

To ensure consistency across 100+ endpoints, all BigWish APIs adhere to a strict design contract.

### 1.1 Reusable GET structure

Every "list" endpoint (`/admin/products`, `/orders`, etc.) must support:

*   **Pagination**:
    *   `page`: Page index (1-based).
    *   `page_size`: Limit per page (Max 100).
*   **Sorting**:
    *   `sort_by`: Field name (e.g., `created_at`, `total_amount`).
    *   `sort_order`: `asc` or `desc`.
*   **Filtering**:
    *   Status filters (e.g., `?status=pending&status=approved`).
    *   Range filters (e.g., `?price_min=100&price_max=500`).
*   **Searching**:
    *   `search`: Global text search across primary identifying fields (Name, Email, SKU).

### 1.2 Standard Response Format

**Success (List)**:
```json
{
  "success": true,
  "data": [...],
  "meta": {
    "total_count": 1250,
    "total_pages": 63,
    "current_page": 1,
    "page_size": 20
  }
}
```

**Success (Single Entity)**:
```json
{
  "success": true,
  "data": { ... }
}
```

### 1.3 Error Handling Strategy

Errors must never return raw stack traces to the client.

| Status Code | Meaning | Use Case |
| :--- | :--- | :--- |
| 400 | Bad Request | Validation errors (Pydantic), illegal state transitions. |
| 401 | Unauthorized | Missing or expired JWT. |
| 403 | Forbidden | RBAC permission failure. |
| 404 | Not Found | Entity ID does not exist. |
| 422 | Unprocessable Entity | Form validation/schema errors. |
| 429 | Too Many Requests | Rate limiting (IP or User-based). |
| 500 | Internal Error | Unhandled backend exceptions. |

**Standard Error Payload**:
```json
{
  "success": false,
  "error": {
    "code": "INSUFFICIENT_FUNDS",
    "message": "User wallet does not have enough Biggy Points.",
    "details": {
       "required": 500,
       "current": 120
    }
  }
}
```

## 2. Business State Machines

### 2.1 Draft vs Publish Flow

Entities like Product, Blog, and Theme follow a strict lifecycle:
1.  **DRAFT**: Only visible to creator/admin. Can have incomplete data.
2.  **READY**: All mandatory fields present, pending final review.
3.  **PUBLISHED**: Visible to target users. Historically immutable for critical fields.
4.  **ARCHIVED**: Not visible to users, but preserved for data integrity.

### 2.2 Order Status Flow

Orders utilize a directed graph for state transitions:
`PENDING_PAYMENT` -> `PAYMENT_CONFIRMED` -> `PROCESSING` -> `DISPATCHED` -> `DELIVERED`

*   **Rules**:
    *   Status cannot "go back" (e.g., Delivered to Dispatched).
    *   Cancellation only allowed before `PROCESSING`.
    *   Automatic timeout for `PENDING_PAYMENT` after 24 hours.

## 3. Specialized Engines Design

### 3.1 Voucher Wallet Ledger Design

*   **Atomic Transactions**: Balance is never updated; it is realized.
*   **Double-Entry Proof**: Every credit to a user wallet must have a corresponding debit from a source (Vendor or Platform).
*   **Fraud Prevention**: Transaction signatures ensure ledger records cannot be tampered with.

### 3.2 Role Permission Engine (RBAC)

*   **Hierarchical Roles**: Roles can inherit permissions (e.g., `SUPER_ADMIN` > `ADMIN` > `MODERATOR`).
*   **Contextual Permissions**: Permissions can be scoped (e.g., `ORDER_EDIT` only if `order.vendor_id == user.vendor_id`).

### 3.3 Feature Toggle System

*   Allows runtime enabling/disabling of modules (e.g., "Maintenance Mode for 2FA" or "New Theme UI").
*   Managed via `app/core/settings_routes.py`.
