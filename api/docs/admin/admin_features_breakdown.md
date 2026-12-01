# Admin Features Breakdown - BigWish Platform

## 1. Feature Map & Analysis

| Feature Name | Sub Feature | Purpose | API Category | Workflow Complexity | Dependencies |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Dashboard** | Metrics | Real-time platform KPI visualization. | `analytics` | Low | Redis, Postgres |
| | Pending Tasks | Aggregated list of items requiring approval. | `cms`, `orders` | Medium | Customizations |
| **RBAC** | Sub-Admin | Creation and scoping of internal users. | `rbac` | High | Auth |
| | Permission Matrix| Mapping actions to roles. | `rbac` | High | Security |
| **Products** | 4-Section Wizard | Enterprise-grade product definition. | `products` | High | Customizations |
| | Draft/Publish | Lifecycle management. | `products` | Medium | CMS Logic |
| **Themes** | Kit Creation | Bundling products for corporate gifting. | `themes` | Medium | Products |
| **User Mgmt** | Lead Tracking | Tracking catalogue downloads for B2B. | `cms/leads` | Low | Email, S3 |
| **Brand Store** | Approval Flow | Onboarding new corporate tenants. | `vendors` | Medium | Users, Wallets |
| **Waitlets** | Voucher Engine | Large-scale Biggy Point allocation. | `wallets` | High | Ledger |
| **CMS** | Scheduling | Auto-publish/unpublish engine. | `cms` | Medium | Celery/Cron |
| | Blogs/Case Study | SEO-driven content marketing. | `cms` | Low | Media Svc |
| **Gov & Config** | Platform Info | Global system metadata. | `core/settings` | Low | Cache |
| | Security Ctrl | Enforcing MFA, Session limits. | `auth/security`| High | Auth Provider |

## 2. Technical Dependencies & Constraints

1.  **RBAC Scope Constraint**: ADMIN-scoped roles must never be assigned to VENDOR users. This is enforced at the service level in `rbac/services.py`.
2.  **Ledger Integrity**: All wallet features depend on the `ledger_entries` table. There is no source of truth for balance other than the sum of immutable entries.
3.  **Proof Non-Repudiation**: Product customization depends on server-side rendering. Frontend previews are treated as non-binding.
4.  **GDPR Compliance**: Lead tracking in User Management requires anonymization logic (currently implemented as a 2-year retention job).
