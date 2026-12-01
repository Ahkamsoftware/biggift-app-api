# Model Inventory - BIGWISH Enterprise Audit

## 1. Identity & Access Layer (RBAC)
| Model Name | Purpose | Key Fields | Relationships | Dependency Level |
| :--- | :--- | :--- | :--- | :--- |
| **User** | Central identity entity | email, user_type, status | Roles, Profiles | L0 (Root) |
| **Role** | RBAC container | code, scope | Permissions, Users | L1 |
| **Permission** | Atomic capability | code, module, action | Roles | L2 |
| **UserRole** | User-Role mapping | user_id, role_id | User, Role | L1 |
| **AuditLog** | Auth event trail | event, user_id, resource | - | L2 |

## 2. Multi-Tenant Infrastructure
| Model Name | Purpose | Key Fields | Relationships | Dependency Level |
| :--- | :--- | :--- | :--- | :--- |
| **Vendor** | Tenant / Brand Store | company_name, slug | Wallets, Products | L0 (Root) |
| **AdminProfile** | Platform admin context | user_id, managed_org | User | L1 |
| **VendorProfile** | Vendor admin context | user_id, vendor_id | User, Vendor | L1 |
| **EmployeeProfile**| Corporate employee | user_id, vendor_id | User, Vendor | L1 |
| **Address** | Shipping/Billing store | user_id, label, city | User | L2 |

## 3. Product & Catalog Layer
| Model Name | Purpose | Key Fields | Relationships | Dependency Level |
| :--- | :--- | :--- | :--- | :--- |
| **Category** | L1 classification | name, slug | Subcategories | L1 |
| **Subcategory** | L2 classification | category_id, slug | Category, Products | L2 |
| **Product** | Base SKU entity | vendor_id, sku, status | Variants, Specs | L1 (Platform/Vendor) |
| **ProductVariant** | SKU variations | product_id, sku, attrs | Product, Stock | L2 |
| **ProductStock** | Inventory tracking | variant_id, quantity | Variant | L3 |
| **BrandingArea** | Customization spec | product_id, area_id | Product | L2 |

## 4. Order & Transaction Layer
| Model Name | Purpose | Key Fields | Relationships | Dependency Level |
| :--- | :--- | :--- | :--- | :--- |
| **Order** | Client purchase root | order_number, status | Items, Kits | L1 |
| **OrderItem** | Line item (Snapshot) | order_id, product_id | Order, Product | L2 |
| **Kit** | Theme snapshot in Order| order_id, theme_id | Order, KitItems | L2 |
| **KitItem** | Item within a Kit | kit_id, product_id | Kit, Product | L3 |
| **Customization** | Order-specific design | order_item_id, status | VisualProof | L3 |
| **VisualProof** | Formal proof (Binding) | customization_id, hash | Customization | L4 |
| **Wallet** | Ledger owner | vendor_id, type | Ledger Entries | L1 |

## 5. Marketing & CMS Layer
| Model Name | Purpose | Key Fields | Relationships | Dependency Level |
| :--- | :--- | :--- | :--- | :--- |
| **Content** | CMS Root (Blog/Banner)| content_type, slug | Media, Versions | L1 |
| **Theme** | Curated catalog set | vendor_id, type, slug | Products, Kits | L1 |
| **Lead** | Inquiry capture | email, source, status | Enquiries | L1 |
| **Enquiry** | Active quote request | lead_id, type, subject | Lead | L2 |
