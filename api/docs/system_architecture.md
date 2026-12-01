# System Architecture - BigWish Platform

## 1. Executive Summary

**BigWish** is an enterprise-grade corporate gifting and e-commerce platform designed to bridge the gap between corporate rewards and high-end retail. The platform provides a seamless experience for four secondary personas, managed through a robust centralized backend.

*   **Platform Goal**: To provide a scalable, secure, and highly customizable gifting solution for small to large enterprises.
*   **Target Users**: Corporate HR/Engagement teams (Vendor Admins), Employees (Vendor Users), Brand Owners (Vendors), and Public Shoppers (Normal Users).
*   **Business Model**: SaaS-based platform fee + Transactional margins + Biggy Point wallet monetization.
*   **Core Differentiators**:
    *   **High-Volume Customization**: Server-side proof generation for legally binding approvals.
    *   **Unified Wallet**: Cross-vendor corporate currency (Biggy Points).
    *   **Kit Builder**: Dynamic bundling of products into themed "experience boxes".

## 2. Monolithic FastAPI Architecture

The platform follows a **Modular Monolith** pattern. This approach ensures high development velocity while maintaining logical separation for future microservices migration if required.

### 2.1 Module Layer Separation

Each domain module (e.g., `orders`, `wallets`, `products`) is organized into the following layers:
1.  **API Layer (Routes)**: Handles HTTP requests, input validation (Pydantic), and response serialization.
2.  **Service Layer**: Encapsulates business logic, state transitions, and coordination between multiple entities.
3.  **Repository/Data Access Layer**: Abstracted via SQLAlchemy ORM for database operations.
4.  **Security Layer**: RBAC checks and dependency injection for authorization.

### 2.2 Suggested Folder Structure

```text
app/
├── core/               # Cross-cutting concerns (DB, Config, Security, Middleware)
├── auth/               # JWT, OTP, MFA logic
├── users/              # Identity management
├── rbac/               # Permission matrix & Role-based Access Control
├── vendors/            # Brand store & Vendor lifecycle
├── products/           # Catalog management (Categories, Variants, Specs)
├── customizations/     # Branding Area & Visual Proof Engine
├── themes/             # Kit/Bundle logic & Wizard
├── orders/             # State machine-driven order management
├── wallets/            # Ledger-based Biggy Points system
├── cms/                # Content management (Blogs, Banners, Case Studies)
├── bulk_imports/       # Async processing for CSV/Excel uploads
├── notifications/      # Event-driven Email/SMS service
├── search/             # Catalog indexing and search logic
├── analytics/          # Business intelligence and aggregation
└── main.py             # Application entry point
```

### 2.3 Database Layer Strategy

*   **Engine**: PostgreSQL (Production) / SQLite (Development).
*   **ORM**: SQLAlchemy 2.0 (Async/Await).
*   **Migrations**: Alembic for version-controlled schema evolves.
*   **Indexing Strategy**: Selective B-Tree indexing on primary identifiers, timestamps, and status fields to optimize high-volume queries (>100k users).
*   **Isolation**: Strict `vendor_id` scoping for all vendor-related data to ensure tenant privacy.

### 2.4 Event & Notification Flow

The system utilizes an internal event publisher pattern to decouple business logic from notifications.
*   **Trigger**: Order status change or Wallet transaction.
*   **Process**: Service emits an event (e.g., `OrderPlaced`).
*   **Subscriber**: `NotificationService` listens and sends SMTP-configurable emails or in-app alerts.

### 2.5 Security Architecture

*   **Authentication**: JWT-based stateless auth with Access/Refresh tokens.
*   **Authorization**: Granular RBAC where permissions are cached in the user token or redis.
*   **Data Protection**: 
    *   Passwords hashed using Argon2/BCrypt.
    *   Sensitive PII encrypted at rest where required.
    *   CORS/HSTS/CSP headers enforced via middleware.

### 2.6 Media Storage Strategy

*   **Provider**: AWS S3 for bulk storage / Cloudinary for dynamic image optimization.
*   **Flow**: Client uploads to temporary signed URL -> Server processes/validates -> Final move to persistent storage.
*   **Delivery**: CloudFront/Akamai CDN for low-latency asset delivery.

### 2.7 Payment & Financials

*   **Payment Gateway**: Razorpay (Webhooks for async confirmation).
*   **Transaction Integrity**: Wallet operations use a "Ledger-First" approach (no `balance` field in `Wallet` table; derived from sum of immutable ledger entries).
*   **Idempotency**: All payment-related APIs enforce idempotency keys to prevent double-charging.

### 2.8 Logging & Monitoring

*   **Structured Logging**: JSON logs for ElasticSearch/CloudWatch consumption.
*   **Audit Trail**: Every critical change (Status change, Permission change) is logged in a specialized `AuditLog` table with IP/UserAgent context.
*   **Health Checks**: `/health` endpoint performing deep checks on DB, Redis, and S3 connectivity.

### 2.9 Backup & Maintenance Strategy

*   **Backups**: Daily automated snapshots with 30-day retention policies.
*   **Maintenance**: Rolling updates to ensure zero downtime.
*   **Scaling**: Stateless backend allows horizontal scaling via Kubernetes/AWS ECS.
