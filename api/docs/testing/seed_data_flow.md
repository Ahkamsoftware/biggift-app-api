# Seed Data Flow - BIGWISH Enterprise Design

## 1. Platform Admin Flow (Orchestration)
```mermaid
graph TD
    A[Super Admin] --> B(Create Category)
    B --> C(Create Platform Product)
    C --> D(Define Branding Areas)
    D --> E(Publish Catalog)
    A --> F(Review Brand Store Request)
    F --> G{Approve?}
    G -->|Yes| H(Provision Vendor Tenant)
    H --> I(Create Vendor Admin User)
    I --> J(Initialize System Wallet)
```

## 2. Corporate Onboarding Flow (B2B)
```mermaid
graph TD
    A[Vendor Admin] --> B(Bulk Upload Employees)
    B --> C(Employee User & Profile Creation)
    C --> D(Employee Wallet Provisioning)
    A --> E(Purchase Biggy Points)
    E --> F[Admin Approval]
    F --> G(Credit Vendor Master Wallet)
    G --> H(Allocate Points to Employees)
    H --> I(Employee Wallet Ledger Entry)
```

## 3. Customization & Order Flow (Transactional)
```mermaid
graph TD
    A[Employee/User] --> B(Select Customizable Product)
    B --> C(Upload Logo/Define Text)
    C --> D(Create Customization Draft)
    D --> E(Place Order)
    E --> F(Customization status = SUBMITTED)
    F --> G[Admin Review]
    G --> H(Generate Visual Proof)
    H --> I(Approve Proof)
    I --> J(Order status = PROOF_APPROVED)
    J --> K(Final Production)
```

## 4. Theme & Kit Flow (Campaign)
```mermaid
graph TD
    A[Admin/Vendor] --> B(Create Theme)
    B --> C(Select Product Collection)
    C --> D(Publish Theme)
    E[User] --> F(Browse Theme)
    F --> G(Add Theme to Cart)
    G --> H(Kit Snapshot Created)
    H --> I(Validate Kit Total == Sum of Items)
    I --> J(Proceed to Checkout)
```

## 5. Financial Audit Flow (Ledger)
```mermaid
graph TD
    A[Transaction T1] --> B(Debit Wallet A)
    B --> C(Credit Wallet B)
    C --> D(Create Ledger Entries E1, E2)
    D --> E(Update Wallet Versions)
    E --> F(Balance Check: Sum Ledger == Current Sum)
```
