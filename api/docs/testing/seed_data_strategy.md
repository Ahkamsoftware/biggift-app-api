# Seed Data Strategy - BIGWISH Enterprise Design

## 1. Core Identity & RBAC (Foundation)
| Entity | Seed Volume | Example Business Scenario | Data Dependencies |
| :--- | :--- | :--- | :--- |
| **User (Super Admin)** | 2 | Platform owners (BigWish Internal). | None |
| **Roles / Perms** | 5 Roles / 50 Perms| Admin, Auditor, Support, VendorAdmin, Employee. | None |
| **Vendor** | 10 | Fortune 500 Clients (Google, Microsoft, etc.). | None |
| **AdminProfile** | 5 | BigWish Support Agents. | User, ManagedOrg |

## 2. Product Catalog (Volume)
| Entity | Seed Volume | Example Business Scenario | Data Dependencies |
| :--- | :--- | :--- | :--- |
| **Category** | 8 | Electronics, Lifestyle, Stationery, Gourmet. | None |
| **Subcategory** | 24 | Smartwatches, PremiumPens, CorporateHampers. | Category |
| **Product** | 200 | "Smart Bottle with Temp Display" (Customizable).| Subcategory, Vendor(Optional)|
| **ProductVariant** | 600 | Multiple colors (Blue, Black, Silver) per product.| Product |
| **Stock** | 600 | Healthy stock (1k+) vs Low stock (5 units). | ProductVariant |

## 3. Financial & Corporate (Business)
| Entity | Seed Volume | Example Business Scenario | Data Dependencies |
| :--- | :--- | :--- | :--- |
| **EmployeeProfile** | 5,000 | Bulk uploaded employees for "Tenant A". | User, Vendor |
| **Wallet** | 5,010 | 1 per Vendor (Master), 1 per Employee. | Vendor, Employee |
| **Voucher Request** | 50 | Vendor A requesting ₹10L top-up. | Vendor, Admin |
| **Voucher Ledger** | 10k+ | Points allocation from Vendor to Employees. | Wallet |

## 4. Engagement & CMS (Content)
| Entity | Seed Volume | Example Business Scenario | Data Dependencies |
| :--- | :--- | :--- | :--- |
| **Theme** | 15 | "Diwali Celebration 2026", "New Joiner Kit". | Vendor(Opt), Category |
| **ThemeProduct** | 100 | Mapping 6-10 products to each theme. | Theme, Product |
| **Banners / Blogs** | 20 | Corporate Gifting Trends 2026. | User (Author), Media |

## 5. Transactional (Lifecycle)
| Entity | Seed Volume | Example Business Scenario | Data Dependencies |
| :--- | :--- | :--- | :--- |
| **Order** | 1,000 | Mixed status (New, Paid, Out for Delivery). | User, Product, Vendor |
| **Customization** | 500 | Logo uploads for Hamper branding. | OrderItem, BrandingArea |
| **VisualProof** | 500 | Admin approved proofs with HASH validation. | Customization |
| **Enquiry** | 100 | Bulk quote request for 5k units of specific SKU.| Lead, User |
