# Admin Frontend Feature Map - BigWish

## Summary
This map details the current Admin Panel features and their corresponding backend API status based on source code analysis of the React frontend (`gift-hive-market`).

| Screen | UI Feature | API Expected | Backend Status |
| :--- | :--- | :--- | :--- |
| **Brand Stores** | Client Onboarding Form | `POST /api/v1/vendors` | Partial (CRUD exists, missing industry/logo fields) |
| **Brand Stores** | Store Requests List | `GET /api/v1/vendors/requests` | **Available** |
| **User Management** | Add Admin/Vendor | `POST /api/v1/users` | **Available** |
| **User Management** | Inquiries List | `GET /api/v1/cms/leads` | **Available** |
| **Content Management** | Blog/Banner List | `GET /api/v1/cms/posts` | **Missing** (Frontend uses hardcoded array) |
| **Voucher Ledger** | Transaction History | `GET /api/v1/wallets/transactions` | **Missing** (Frontend uses mock data) |
| **Voucher Ledger** | Client Summary | `GET /api/v1/wallets/summary` | **Missing** (Frontend uses mock data) |
| **Order Management** | Global Order List | `GET /api/v1/orders` | **Partial** (Backend exists, Frontend mocks response) |
| **Dashboard** | Revenue/User Metrics | `GET /api/v1/admin/stats` | **Missing** (Frontend uses hardcoded stats) |
| **Settings** | System Config | `GET /api/v1/core/settings` | **Missing Integration** (UI is "Coming Soon") |
| **Product Wizard** | Customization Pricing | `POST /api/v1/customizations/price` | **Missing** (Logic handled in frontend mock) |
| **Product Wizard** | Image Upload | `POST /products/admin/.../images` | **Available** |
