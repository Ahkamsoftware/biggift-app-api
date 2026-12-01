# BigGift Multi-Vendor E-Commerce Platform

**Version:** 1.1.0-hotfix-p0  
**Last Updated:** February 28, 2026

## Overview

BigGift is a comprehensive multi-vendor e-commerce platform built with FastAPI, PostgreSQL, and Redis. The platform supports corporate gifting, employee management, vendor operations, and full order fulfillment workflows.

---

## 🚀 Quick Start

### Prerequisites

- Docker & Docker Compose
- Python 3.11+
- PostgreSQL 15+
- Redis 7+

### Local Development

```bash
# Clone repository
git clone <repository-url>
cd biggift

# Copy environment file
cp .env.example .env

# Start services
docker-compose up -d

# Run migrations
docker-compose exec app alembic upgrade head

# Access application
# API: http://localhost:8000
# API Docs: http://localhost:8000/docs
# Admin: http://localhost:8000/admin
```

---

## 🏥 Health Check Endpoints

### Main Health Check
```
GET /health
```

Returns comprehensive health status of all system dependencies.

**Response (200 OK - Healthy):**
```json
{
  "status": "ok",
  "timestamp": "2026-02-28T02:40:49.862539",
  "project": "BigGift",
  "services": {
    "database": {
      "status": "healthy"
    },
    "cloudinary": {
      "status": "healthy"
    },
    "cache": {
      "status": "healthy",
      "message": "Connected"
    }
  }
}
```

**Response (503 Service Unavailable - Degraded):**
```json
{
  "status": "degraded",
  "timestamp": "2026-02-28T02:40:49.862539",
  "project": "BigGift",
  "services": {
    "database": {"status": "healthy"},
    "cloudinary": {"status": "healthy"},
    "cache": {
      "status": "unhealthy",
      "message": "Cache error: Connection refused"
    }
  }
}
```

---

### Liveness Probe (Kubernetes)
```
GET /health/live
```

**Purpose:** Kubernetes liveness check. Returns 200 if application process is running.

**Response (200 OK):**
```json
{
  "status": "alive",
  "timestamp": "2026-02-28T02:40:04.647830",
  "service": "BigGift"
}
```

**When to use:**
- Container orchestration liveness checks
- Kubernetes will restart pod if this returns non-200
- Does NOT check dependencies (fast check)

**Kubernetes Configuration:**
```yaml
livenessProbe:
  httpGet:
    path: /health/live
    port: 8000
  initialDelaySeconds: 30
  periodSeconds: 10
  failureThreshold: 3
```

---

### Readiness Probe (Kubernetes)
```
GET /health/ready
```

**Purpose:** Kubernetes readiness check. Returns 200 only if ready to serve traffic.

**Response (200 OK - Ready):**
```json
{
  "status": "ready",
  "timestamp": "2026-02-28T02:40:10.775233"
}
```

**Response (503 Service Unavailable - Not Ready):**
```json
{
  "status": "not_ready",
  "timestamp": "2026-02-28T02:40:10.775233",
  "error": "Database connection failed"
}
```

**When to use:**
- Container orchestration readiness checks
- Kubernetes will remove pod from load balancer if this returns 503
- Pod will NOT be restarted (only removed from traffic)

**Kubernetes Configuration:**
```yaml
readinessProbe:
  httpGet:
    path: /health/ready
    port: 8000
  initialDelaySeconds: 10
  periodSeconds: 5
  failureThreshold: 2
```

---

## 🏗 Architecture

### Technology Stack

- **API Framework:** FastAPI (async)
- **ORM:** SQLAlchemy 2.0 (async)
- **Database:** PostgreSQL 15
- **Cache:** Redis 7
- **Task Queue:** Celery
- **File Storage:** Cloudinary
- **Authentication:** JWT tokens

### Project Structure

```
biggift/
├── app/
│   ├── audit/              # Audit logging system
│   ├── auth/               # Authentication & JWT
│   ├── core/               # Core configuration, database, cache
│   ├── customizations/     # Product customization logic
│   ├── disputes/           # Order dispute management
│   ├── notifications/      # Email & SMS notifications
│   ├── orders/             # Order lifecycle & payments
│   ├── products/           # Product catalog management
│   ├── rbac/               # Role-based access control
│   ├── users/              # User & employee management
│   ├── vendors/            # Vendor operations
│   ├── wallets/            # Wallet & ledger system
│   ├── wishlists/          # Wishlist functionality
│   └── main.py             # Application entry point
├── alembic/                # Database migrations
├── docs/                   # Documentation
├── scripts/                # Utility scripts
├── docker-compose.yml      # Base Docker configuration
└── Dockerfile              # Container definition
```

---

## 🔐 Security & Compliance

### Audit Logging

All financial operations are automatically logged to the `audit_logs` table:

**Logged Operations:**
- Refund approvals/rejections
- Manual order reconciliations
- Order cancellations
- Payment captures
- Wallet transactions

**Audit Log Fields:**
- `user_id` - WHO performed the action
- `action` - WHAT action (CREATE, UPDATE, DELETE)
- `entity_type` - Entity affected (ORDER, PAYMENT, WALLET)
- `entity_id` - Specific entity ID
- `changes` - Detailed change data (JSONB)
- `ip_address` - Request origin
- `user_agent` - Client information
- `created_at` - Timestamp

**Query Audit Logs (Admin API):**
```bash
GET /api/v1/rbac/audit/logs?limit=100&offset=0
Authorization: Bearer {admin_token}
```

**Retention Policy:** 7 years (regulatory compliance)

---

### Webhook Security

Payment webhooks (Razorpay) include:
- ✅ HMAC signature verification
- ✅ Idempotency protection (prevents replay attacks)
- ✅ Amount verification (validates captured amount)
- ✅ Comprehensive logging
- ✅ Optional IP allowlist

**Endpoint:** `POST /api/v1/orders/webhooks/razorpay`

---

## 🔧 Development

### Running Tests

```bash
# Run all tests
docker-compose exec app pytest

# Run specific test file
docker-compose exec app pytest app/products/tests/test_admin_wizard.py

# Run with coverage
docker-compose exec app pytest --cov=app --cov-report=html
```

### Database Migrations

```bash
# Create new migration
docker-compose exec app alembic revision -m "description"

# Run migrations
docker-compose exec app alembic upgrade head

# Rollback migration
docker-compose exec app alembic downgrade -1
```

### Database Access

```bash
# Connect to PostgreSQL
docker-compose exec postgres psql -U postgres -d biggift_db

# Backup database
./scripts/db_backup.sh

# Restore database
docker-compose exec -T postgres psql -U postgres -d biggift_db < backup.sql
```

---

## 📊 Monitoring

### Health Checks

**Local Development:**
```bash
# Check all services
curl http://localhost:8000/health

# Check liveness
curl http://localhost:8000/health/live

# Check readiness
curl http://localhost:8000/health/ready
```

**Docker Health Check:**
The app container includes automatic health checks:
```yaml
healthcheck:
  test: ["CMD", "curl", "-f", "http://localhost:8000/health/ready"]
  interval: 30s
  timeout: 10s
  retries: 3
```

View health status:
```bash
docker ps
# Look for "(healthy)" next to biggift_app
```

---

### Logs

**Application Logs:**
```bash
# View all app logs
docker-compose logs -f app

# View last 100 lines
docker-compose logs app --tail 100

# Filter for errors
docker-compose logs app | grep -i error
```

**Celery Worker Logs:**
```bash
docker-compose logs -f celery_worker
```

**Database Logs:**
```bash
docker-compose logs -f postgres
```

---

## 🚀 Deployment

### Docker Compose

**Development:**
```bash
docker-compose up -d
# Uses docker-compose.override.yml automatically
```

**Production:**
```bash
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

### Environment Variables

Key environment variables (see `.env.example` for complete list):

```env
# Database
DATABASE_URL=postgresql+asyncpg://user:pass@localhost:5432/biggift_db

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# JWT
SECRET_KEY=your-secret-key-here
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

# Cloudinary
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

# Razorpay
RAZORPAY_KEY_ID=your-key-id
RAZORPAY_KEY_SECRET=your-key-secret
```

---

## 📚 API Documentation

### Interactive Docs

- **Swagger UI:** http://localhost:8000/docs
- **ReDoc:** http://localhost:8000/redoc
- **OpenAPI JSON:** http://localhost:8000/openapi.json

### Key Endpoints

**Authentication:**
- `POST /api/v1/auth/register` - User registration
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/refresh` - Refresh token

**Products:**
- `GET /api/v1/products` - List products (public)
- `GET /api/v1/products/{product_id}` - Get product details
- `POST /api/v1/admin/products` - Create product (admin)

**Orders:**
- `POST /api/v1/orders` - Create order
- `GET /api/v1/orders/{order_id}` - Get order details
- `POST /api/v1/orders/{order_id}/cancel` - Cancel order

**Refunds:**
- `POST /api/v1/admin/payments/refunds/{refund_id}/approve` - Approve refund (admin)
- `POST /api/v1/admin/payments/refunds/{refund_id}/reject` - Reject refund (admin)

---

## 🐛 Troubleshooting

### Common Issues

**Issue: Health check fails**
```bash
# Check service status
docker-compose ps

# Check app logs
docker-compose logs app --tail 50

# Check database connectivity
docker-compose exec postgres pg_isready

# Check Redis connectivity
docker-compose exec redis redis-cli ping
```

**Issue: Database migration fails**
```bash
# Check current version
docker-compose exec app alembic current

# View migration history
docker-compose exec app alembic history

# Force migration to specific version
docker-compose exec app alembic upgrade <revision_id>
```

**Issue: Celery tasks not running**
```bash
# Check Celery worker status
docker-compose logs celery_worker

# Check Redis connection
docker-compose exec redis redis-cli ping

# Inspect active tasks
docker-compose exec app celery -A app.core.celery_app inspect active
```

---

## 🔗 Related Documentation

- **Operations Guide:** [docs/ops/README.md](docs/ops/README.md)
- **API Documentation:** [API_DOCUMENTATION_V2.md](../API_DOCUMENTATION_V2.md)
- **Architecture Audit:** [FULL_BACKEND_ARCHITECTURE_ANALYSIS_REPORT.md](../FULL_BACKEND_ARCHITECTURE_ANALYSIS_REPORT.md)
- **Implementation Plan:** [ARCHITECTURE_IMPLEMENTATION_PLAN.md](../ARCHITECTURE_IMPLEMENTATION_PLAN.md)
- **P0 Fixes:** [P0_FIXES_COMPLETED.md](../P0_FIXES_COMPLETED.md)
- **Deployment Checklist:** [P0_DEPLOYMENT_CHECKLIST.md](../P0_DEPLOYMENT_CHECKLIST.md)

---

## 🤝 Contributing

### Code Review Requirements

- [ ] All tests passing
- [ ] No linting errors
- [ ] Audit logging added for financial operations
- [ ] Security review for sensitive endpoints
- [ ] Documentation updated

### Coding Standards

- Use async/await for database operations
- Follow FastAPI dependency injection patterns
- Add type hints to all functions
- Write docstrings for public APIs
- Log exceptions with context

---

## 📞 Support

**Development Issues:** #engineering Slack channel  
**Production Incidents:** PagerDuty → SRE on-call  
**Security Issues:** security@biggift.com

---

## 📄 License

Proprietary - BigGift Corporation
  SUPER_ADMIN:      superadmin@biggift.com   / admin123
  ADMIN:            admin@biggift.com         / admin123
  VENDOR_ADMIN:     vendor@acmegifts.com      / vendor123
  VENDOR_EMPLOYEE:  john.doe@acmegifts.com    / employee123
  NORMAL_USER:      customer@example.com      / user123