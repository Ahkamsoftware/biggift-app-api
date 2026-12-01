# Backend Pending Task List - BIGWISH Admin Module

## 1. High Priority (Mission Critical)

| Task Name | Module | Complexity | Dependency | Priority | Est. Effort |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Global Dashboard Analytics API** | `analytics` | Medium | Orders/Users/Wallets | P0 | 3-5 Days |
| **Customization Price Validator** | `products` | High | Product Models | P0 | 4-6 Days |
| **Vendor Auto-Onboarding Service** | `vendors` | Medium | SMTP/Auth | P1 | 3 Days |
| **Multi-Tenant Wallet Protection** | `wallets` | High | TenantContext | P1 | 5 Days |

## 2. Medium Priority (Functional Gaps)

| Task Name | Module | Complexity | Dependency | Priority | Est. Effort |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **CMS Blog/Banner CRUD Service** | `cms` | Low | CMS Models | P2 | 2 Days |
| **Lead Scoring & Statistics API** | `cms` | Medium | Lead Models | P2 | 2 Days |
| **Product Branding Area Schema** | `products` | Medium | Migration | P2 | 3 Days |
| **Voucher Redemption History API** | `wallets` | Low | Wallet Models | P2 | 1 Day |

## 3. Low Priority (Maintenance & UX)

| Task Name | Module | Complexity | Dependency | Priority | Est. Effort |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **System Settings UI Integration** | `core` | Low | Config Service | P3 | 1 Day |
| **PII Data Masking Middleware** | `auth` | Medium | RBAC System | P3 | 3 Days |
| **Audit Log Visualizer API** | `admin` | Medium | Audit Tables | P3 | 2 Days |

## Summary of Backend Effort
*   **Total Critical High (P0/P1)**: ~18 Days
*   **Total Functional (P2)**: ~8 Days
*   **Total Maintenance (P3)**: ~6 Days
*   **Projected Project Lead Time**: **~6-8 Weeks** for full parity with Frontend UI.
