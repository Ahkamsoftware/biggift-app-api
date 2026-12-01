# 🎁 BigGift Platform - Complete Docker Setup Guide

## 📋 Table of Contents
1. [Project Overview](#project-overview)
2. [Prerequisites](#prerequisites)
3. [Project Architecture](#project-architecture)
4. [Initial Setup](#initial-setup)
5. [Docker Services Explained](#docker-services-explained)
6. [Step-by-Step Setup](#step-by-step-setup)
7. [PostgreSQL Database Management](#postgresql-database-management)
8. [Application Operations](#application-operations)
9. [Development Workflow](#development-workflow)
10. [Production Deployment](#production-deployment)
11. [Troubleshooting](#troubleshooting)
12. [Useful Commands Reference](#useful-commands-reference)

---

## 🎯 Project Overview

**BigGift (BigWish)** is an enterprise-grade corporate gifting and e-commerce platform built with:

- **Backend**: FastAPI (Python 3.12) with Async/Await
- **Database**: PostgreSQL 15 (Primary Database)
- **Cache/Broker**: Redis 7 (Caching + Celery Message Broker)
- **Task Queue**: Celery with Beat scheduler
- **ORM**: SQLAlchemy 2.0 (Async)
- **API Documentation**: Swagger/ReDoc auto-generated
- **Container Orchestration**: Docker Compose

### Key Features
- ✅ Multi-tenant corporate gifting platform
- ✅ Product customization engine with visual proofs
- ✅ Wallet system (Biggy Points)
- ✅ RBAC (Role-Based Access Control)
- ✅ Bulk import/export capabilities
- ✅ Real-time notifications (Email/SMS)
- ✅ Advanced search and analytics
- ✅ Order management with state machines
- ✅ CMS for content management

---

## 📦 Prerequisites

### Required Software
```bash
# Check if installed
docker --version          # Docker 20.10+ required
docker-compose --version  # Docker Compose 2.0+ required
```

### Minimum System Requirements
- **RAM**: 4GB minimum (8GB recommended)
- **Disk**: 10GB free space
- **OS**: Windows 10/11, macOS 10.15+, or Linux
- **Network**: Internet connection for pulling images

### Installation Links
- **Docker Desktop**: https://www.docker.com/products/docker-desktop
- **Windows**: Enable WSL2 backend
- **macOS/Linux**: Follow official Docker installation guide

---

## 🏗️ Project Architecture

### High-Level Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                      CLIENT LAYER                                │
│  ┌──────────────┐                                               │
│  │   Browser    │ ──────► http://localhost:8000                │
│  │   Postman    │ ──────► http://localhost:8000/docs           │
│  └──────────────┘                                               │
└─────────────────────────────────────────────────────────────────┘
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    APPLICATION LAYER                             │
│  ┌──────────────────────────────────────────────────┐           │
│  │   FastAPI App (biggift_app)                     │           │
│  │   • Uvicorn (Dev): Hot reload on port 8000      │           │
│  │   • Gunicorn (Prod): 4 workers                  │           │
│  │   • Health Check: /health endpoint              │           │
│  └──────────────┬───────────────────────────────────┘           │
└─────────────────┼───────────────────────────────────────────────┘
                  ▼
┌─────────────────────────────────────────────────────────────────┐
│                  BACKGROUND TASKS LAYER                          │
│  ┌──────────────────┐        ┌───────────────────────┐         │
│  │ Celery Worker    │        │   Celery Beat         │         │
│  │ (biggift_celery) │        │   (Scheduler)         │         │
│  │ • Email queue    │        │   • Periodic tasks    │         │
│  │ • Stock updates  │        │   • Cron jobs         │         │
│  │ • Priority jobs  │        │   • Analytics         │         │
│  └────────┬─────────┘        └───────────┬───────────┘         │
└───────────┼──────────────────────────────┼─────────────────────┘
            │                              │
            ▼                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    DATA LAYER                                    │
│  ┌──────────────────────┐      ┌───────────────────────┐       │
│  │  PostgreSQL 15       │      │   Redis 7             │       │
│  │  (biggift_postgres)  │      │   (biggift_redis)     │       │
│  │                      │      │                       │       │
│  │  • Port: 5432        │      │   • Port: 6379        │       │
│  │  • DB: biggift_db    │      │   • DB 0: Broker      │       │
│  │  • User: postgres    │      │   • DB 1: Results     │       │
│  │  • Persistent Volume │      │   • DB 2: Cache       │       │
│  └──────────────────────┘      └───────────────────────┘       │
└─────────────────────────────────────────────────────────────────┘
```

### Service Communication Flow

```
User Request → FastAPI → PostgreSQL (Read/Write)
                   ↓
              Redis Cache (Check)
                   ↓
         Celery Task (Async Jobs)
                   ↓
         Celery Beat (Scheduled Tasks)
                   ↓
         Email/SMS/Notifications
```

---

## 🚀 Initial Setup

### Step 1: Clone and Navigate
```bash
# Navigate to project directory
cd d:\BIGGIFT\biggift
```

### Step 2: Environment Configuration
```bash
# Copy example environment file
cp .env.example .env

# Edit .env file with your preferred editor
notepad .env  # Windows
# OR
nano .env     # Linux/macOS
```

### Step 3: Configure Critical Environment Variables

**Essential Settings to Change:**

```bash
# ===== SECURITY (MUST CHANGE FOR PRODUCTION) =====
SECURITY_SECRET_KEY=your-super-secret-key-min-32-chars-change-this-now
# Generate with: python -c "import secrets; print(secrets.token_urlsafe(32))"

# ===== DATABASE =====
POSTGRES_USER=postgres
POSTGRES_PASSWORD=strong_password_here_123!
POSTGRES_DB=biggift_db
POSTGRES_HOST=postgres
POSTGRES_PORT=5432

# ===== REDIS =====
REDIS_HOST=redis
REDIS_PORT=6379

# ===== CELERY =====
CELERY_BROKER_URL=redis://redis:6379/0
CELERY_RESULT_BACKEND=redis://redis:6379/1

# ===== APPLICATION =====
APP_ENV=development
APP_PROJECT_NAME=BigGift
APP_ALLOWED_HOSTS=*

# ===== OPTIONAL SERVICES =====
# AWS S3, Cloudinary, Razorpay, Email SMTP, etc.
# Configure these if you plan to use them
```

---

## 📦 Docker Services Explained

### 1. **postgres** - PostgreSQL Database
- **Image**: `postgres:15-alpine` (lightweight)
- **Container Name**: `biggift_postgres`
- **Purpose**: Primary relational database
- **Port**: 5432 (exposed only in development)
- **Volume**: `postgres_data` (persistent storage)
- **Health Check**: `pg_isready` command
- **Extensions**: uuid-ossp, pg_trgm for full-text search

**What it stores:**
- Users, Roles, Permissions (RBAC)
- Vendors, Products, Categories
- Orders, OrderItems, Customizations
- Wallets, Ledger Entries
- CMS Content, Banners, Themes
- Audit logs, Analytics data

### 2. **redis** - Redis Cache & Message Broker
- **Image**: `redis:7-alpine`
- **Container Name**: `biggift_redis`
- **Purpose**: Caching + Celery message broker
- **Port**: 6379 (exposed only in development)
- **Volume**: `redis_data` (AOF persistence)
- **Memory Limit**: 512MB with LRU eviction

**Database allocation:**
- **DB 0**: Celery broker (task queue messages)
- **DB 1**: Celery result backend (task results)
- **DB 2**: Application cache (API responses, sessions)

### 3. **app** - FastAPI Application
- **Build**: Custom Dockerfile (multi-stage)
- **Container Name**: `biggift_app`
- **Purpose**: Main REST API server
- **Port**: 8000
- **Command (Dev)**: `uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload`
- **Command (Prod)**: `gunicorn app.main:app --workers 4 --worker-class uvicorn.workers.UvicornWorker`

**Features:**
- Auto-reload on code changes (dev mode)
- Health check endpoint: `/health`
- API documentation: `/docs` (Swagger), `/redoc` (ReDoc)
- Depends on postgres and redis being healthy

### 4. **celery_worker** - Background Task Worker
- **Build**: Same as app
- **Container Name**: `biggift_celery_worker`
- **Purpose**: Process asynchronous tasks
- **Concurrency**: 4 workers (configurable)
- **Queues**: email, stock, priority

**Handles:**
- Email notifications
- Stock synchronization
- Order processing
- Report generation
- Bulk imports/exports
- Image processing

### 5. **celery_beat** - Periodic Task Scheduler
- **Build**: Same as app
- **Container Name**: `biggift_celery_beat`
- **Purpose**: Cron-like task scheduler
- **Single Instance**: Only one should run

**Scheduled tasks:**
- Daily analytics aggregation
- Weekly inventory reports
- Abandoned cart reminders
- Wallet expiry notifications
- CMS content publishing

### 6. **flower** - Celery Monitoring (Development Only)
- **Build**: Same as app
- **Container Name**: `biggift_flower`
- **Purpose**: Web-based Celery monitoring
- **Port**: 5555
- **Access**: http://localhost:5555

**Provides:**
- Real-time task monitoring
- Worker status and performance
- Task execution history
- Queue depths and throughput

---

## 🔧 Step-by-Step Setup

### Phase 1: First Time Setup

#### Step 1: Verify Environment File
```bash
# Check if .env exists
ls -la .env

# Verify critical variables are set
cat .env | grep -E "(POSTGRES_|REDIS_|SECURITY_)"
```

#### Step 2: Pull Docker Images (Optional but Recommended)
```bash
# Pre-download images to save time
docker-compose pull

# Expected output:
# Pulling postgres ... done
# Pulling redis    ... done
```

#### Step 3: Build Application Image
```bash
# Build the FastAPI application container
docker-compose build

# This will:
# • Install Python dependencies
# • Copy application code
# • Set up non-root user
# • Create development image

# Build time: ~3-5 minutes (first time)
```

#### Step 4: Start All Services
```bash
# Start in detached mode (background)
docker-compose up -d

# Monitor startup logs
docker-compose logs -f

# Wait for all services to be healthy
# Look for: "Application startup complete"
```

#### Step 5: Verify Services are Running
```bash
# Check service status
docker-compose ps

# Expected output:
# NAME                  STATUS        PORTS
# biggift_postgres      Up (healthy)  5432/tcp
# biggift_redis         Up (healthy)  6379/tcp
# biggift_app           Up (healthy)  0.0.0.0:8000->8000/tcp
# biggift_celery_worker Up (healthy)  
# biggift_celery_beat   Up            
# biggift_flower        Up            0.0.0.0:5555->5555/tcp
```

#### Step 6: Run Database Migrations
```bash
# Apply all database migrations
docker-compose exec app alembic upgrade head

# Expected output:
# INFO  [alembic.runtime.migration] Context impl PostgresqlImpl.
# INFO  [alembic.runtime.migration] Will assume transactional DDL.
# INFO  [alembic.runtime.migration] Running upgrade -> abc123, Initial schema
# ...
```

#### Step 7: Create Super Admin (Optional)
```bash
# Run the superadmin creation script
docker-compose exec app python scripts/create_superadmin.py

# Follow the prompts to create admin user
```

#### Step 8: Seed Initial Data (Optional)
```bash
# Seed RBAC roles and permissions
docker-compose exec app python scripts/seed_rbac.py

# Seed sample products (if needed)
docker-compose exec app python scripts/seed_products.py

# Seed CMS content
docker-compose exec app python scripts/seed_cms_rbac_simple.py
```

#### Step 9: Access the Application
```bash
# Open in browser:
# API Swagger Docs: http://localhost:8000/docs
# API ReDoc: http://localhost:8000/redoc
# Health Check: http://localhost:8000/health
# Celery Monitoring: http://localhost:5555
```

### Phase 2: Verification Checklist

#### ✅ Database Connection
```bash
# Test database connectivity
docker-compose exec app python -c "
from app.core.db import engine
print('Database connection: OK')
"
```

#### ✅ Redis Connection
```bash
# Test Redis connectivity
docker-compose exec redis redis-cli ping
# Expected: PONG
```

#### ✅ API Health Check
```bash
# Test API endpoint
curl http://localhost:8000/health

# Expected JSON response:
# {"status": "healthy", "database": "connected", "redis": "connected"}
```

#### ✅ Celery Worker
```bash
# Check if Celery worker is processing
docker-compose exec celery_worker celery -A app.core.celery_app inspect active

# Expected: Empty list (no active tasks initially)
```

---

## 🗄️ PostgreSQL Database Management

### Accessing PostgreSQL

#### Method 1: Using docker-compose exec
```bash
# Connect to PostgreSQL CLI
docker-compose exec postgres psql -U postgres -d biggift_db

# You'll see the psql prompt:
# biggift_db=#
```

#### Method 2: Using docker exec directly
```bash
# Get container ID
docker ps | grep biggift_postgres

# Connect using container name
docker exec -it biggift_postgres psql -U postgres -d biggift_db
```

#### Method 3: Using GUI Tools (e.g., pgAdmin, DBeaver)
```bash
# Connection details:
Host: localhost
Port: 5432
Database: biggift_db
Username: postgres
Password: (from .env POSTGRES_PASSWORD)
```

### Essential PostgreSQL Commands

#### Database Operations
```sql
-- List all databases
\l

-- Connect to a specific database
\c biggift_db

-- Show current database
SELECT current_database();

-- Database size
SELECT pg_size_pretty(pg_database_size('biggift_db')) as size;
```

#### Table Operations
```sql
-- List all tables in current schema
\dt

-- Describe a specific table
\d users
\d+ users  -- With more details

-- List all schemas
\dn

-- List tables with sizes
SELECT 
    schemaname,
    tablename,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
```

#### Viewing Table Data

```sql
-- View all users (limit 10)
SELECT * FROM users LIMIT 10;

-- Count total users
SELECT COUNT(*) FROM users;

-- View with specific columns
SELECT id, email, user_type, created_at 
FROM users 
ORDER BY created_at DESC 
LIMIT 20;

-- View with WHERE clause
SELECT * FROM users WHERE user_type = 'vendor_admin';

-- View with JOIN example
SELECT 
    u.id,
    u.email,
    r.name as role_name
FROM users u
LEFT JOIN user_roles ur ON u.id = ur.user_id
LEFT JOIN roles r ON ur.role_id = r.id
LIMIT 10;
```

#### Common Table Queries

```sql
-- ===== USERS TABLE =====
-- View all users with their types
SELECT id, email, user_type, is_active, created_at 
FROM users 
ORDER BY created_at DESC;

-- Count users by type
SELECT user_type, COUNT(*) as count 
FROM users 
GROUP BY user_type;

-- ===== PRODUCTS TABLE =====
-- View all products
SELECT id, name, vendor_id, base_price, stock_quantity, status 
FROM products 
LIMIT 20;

-- View products with vendor information
SELECT 
    p.id,
    p.name as product_name,
    v.store_name as vendor_name,
    p.base_price,
    p.stock_quantity,
    p.status
FROM products p
JOIN vendors v ON p.vendor_id = v.id
LIMIT 20;

-- ===== ORDERS TABLE =====
-- View recent orders
SELECT 
    id,
    user_id,
    status,
    total_amount,
    created_at
FROM orders
ORDER BY created_at DESC
LIMIT 20;

-- Order statistics
SELECT 
    status,
    COUNT(*) as count,
    SUM(total_amount) as total_revenue
FROM orders
GROUP BY status;

-- ===== WALLETS TABLE =====
-- View user wallets
SELECT 
    w.id,
    u.email,
    w.wallet_type,
    w.status,
    w.created_at
FROM wallets w
JOIN users u ON w.owner_id = u.id
LIMIT 20;

-- ===== LEDGER ENTRIES =====
-- View recent transactions
SELECT 
    le.id,
    le.wallet_id,
    le.amount,
    le.entry_type,
    le.reference_type,
    le.reference_id,
    le.description,
    le.created_at
FROM ledger_entries le
ORDER BY le.created_at DESC
LIMIT 50;

-- Calculate wallet balances
SELECT 
    w.id as wallet_id,
    u.email,
    SUM(CASE WHEN le.entry_type = 'credit' THEN le.amount ELSE -le.amount END) as balance
FROM wallets w
JOIN users u ON w.owner_id = u.id
LEFT JOIN ledger_entries le ON w.id = le.wallet_id
GROUP BY w.id, u.email;

-- ===== VENDORS TABLE =====
-- View all vendors
SELECT 
    id,
    store_name,
    store_slug,
    status,
    created_at
FROM vendors
ORDER BY created_at DESC;

-- ===== ROLES & PERMISSIONS =====
-- View all roles
SELECT * FROM roles;

-- View permissions
SELECT * FROM permissions;

-- View user role assignments
SELECT 
    u.email,
    r.name as role_name,
    ur.assigned_at
FROM user_roles ur
JOIN users u ON ur.user_id = u.id
JOIN roles r ON ur.role_id = r.id
ORDER BY ur.assigned_at DESC;
```

#### Data Modification (Use with Caution!)

```sql
-- Update user status
UPDATE users 
SET is_active = true 
WHERE email = 'user@example.com';

-- Update product price
UPDATE products 
SET base_price = 1999.00 
WHERE id = 'product-id-here';

-- Delete a specific record (soft delete is preferred)
UPDATE users 
SET deleted_at = NOW() 
WHERE id = 'user-id-here';

-- Hard delete (use with extreme caution)
DELETE FROM users WHERE id = 'user-id-here' AND deleted_at IS NOT NULL;
```

#### Database Maintenance Commands

```sql
-- Vacuum a table (reclaim storage)
VACUUM ANALYZE users;

-- Reindex a table
REINDEX TABLE users;

-- Check table bloat
SELECT 
    schemaname,
    tablename,
    pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size,
    n_live_tup,
    n_dead_tup
FROM pg_stat_user_tables
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;
```

#### Advanced Queries

```sql
-- Full-text search on products
SELECT * FROM products 
WHERE to_tsvector('english', name || ' ' || description) @@ to_tsquery('english', 'gift');

-- Find duplicate emails
SELECT email, COUNT(*) 
FROM users 
GROUP BY email 
HAVING COUNT(*) > 1;

-- Active sessions/connections
SELECT 
    pid,
    usename,
    application_name,
    client_addr,
    state,
    query
FROM pg_stat_activity
WHERE datname = 'biggift_db';

-- Lock monitoring
SELECT 
    t.schemaname,
    t.relname,
    l.locktype,
    l.mode,
    l.granted
FROM pg_locks l
JOIN pg_stat_user_tables t ON l.relation = t.relid;
```

### Database Backup & Restore

#### Backup Database
```bash
# Create backup directory
mkdir -p backups

# Full database backup
docker-compose exec postgres pg_dump -U postgres biggift_db > backups/biggift_backup_$(date +%Y%m%d_%H%M%S).sql

# Compressed backup
docker-compose exec postgres pg_dump -U postgres biggift_db | gzip > backups/biggift_backup_$(date +%Y%m%d_%H%M%S).sql.gz

# Backup specific table
docker-compose exec postgres pg_dump -U postgres -t users biggift_db > backups/users_backup.sql
```

#### Restore Database
```bash
# Restore from SQL file
cat backups/biggift_backup_20240101_120000.sql | docker-compose exec -T postgres psql -U postgres biggift_db

# Restore from compressed backup
gunzip -c backups/biggift_backup_20240101_120000.sql.gz | docker-compose exec -T postgres psql -U postgres biggift_db

# Restore specific table
cat backups/users_backup.sql | docker-compose exec -T postgres psql -U postgres biggift_db
```

#### Reset Database (Development Only)
```bash
# Stop all services
docker-compose down

# Remove database volume
docker volume rm biggift_postgres_data

# Start services again
docker-compose up -d

# Run migrations
docker-compose exec app alembic upgrade head
```

### Database Monitoring

```bash
# Monitor database logs
docker-compose logs -f postgres

# Check PostgreSQL version
docker-compose exec postgres psql -U postgres -c "SELECT version();"

# Check database status
docker-compose exec postgres pg_isready -U postgres

# View active connections
docker-compose exec postgres psql -U postgres -c "SELECT count(*) FROM pg_stat_activity WHERE datname='biggift_db';"
```

---

## 🔨 Application Operations

### Starting and Stopping

```bash
# Start all services
docker-compose up -d

# Start specific service
docker-compose up -d app

# Stop all services
docker-compose stop

# Stop specific service
docker-compose stop celery_worker

# Stop and remove containers (keeps volumes)
docker-compose down

# Stop and remove containers + volumes (DESTRUCTIVE)
docker-compose down -v

# Restart a service
docker-compose restart app
```

### Viewing Logs

```bash
# View all logs
docker-compose logs

# Follow logs (real-time)
docker-compose logs -f

# View logs for specific service
docker-compose logs app
docker-compose logs postgres
docker-compose logs celery_worker

# Follow specific service logs
docker-compose logs -f app

# Last 100 lines
docker-compose logs --tail=100 app

# Logs with timestamps
docker-compose logs -t app
```

### Executing Commands

```bash
# Python shell
docker-compose exec app python

# Django-style shell with imports
docker-compose exec app python -c "from app.core.db import *; print('Ready')"

# Run a script
docker-compose exec app python scripts/your_script.py

# Bash shell access
docker-compose exec app bash

# Install new package (temporary)
docker-compose exec app pip install package-name

# Run tests
docker-compose exec app pytest

# Run specific test file
docker-compose exec app pytest tests/test_users.py

# Run with coverage
docker-compose exec app pytest --cov=app tests/
```

### Database Migrations

```bash
# Check current migration status
docker-compose exec app alembic current

# View migration history
docker-compose exec app alembic history

# Upgrade to latest
docker-compose exec app alembic upgrade head

# Upgrade to specific revision
docker-compose exec app alembic upgrade abc123

# Downgrade one revision
docker-compose exec app alembic downgrade -1

# Create new migration (auto-generate)
docker-compose exec app alembic revision --autogenerate -m "Add new column to users"

# Create empty migration
docker-compose exec app alembic revision -m "Custom migration"

# Show SQL for migration (without applying)
docker-compose exec app alembic upgrade head --sql
```

### Celery Operations

```bash
# Check active tasks
docker-compose exec celery_worker celery -A app.core.celery_app inspect active

# Check registered tasks
docker-compose exec celery_worker celery -A app.core.celery_app inspect registered

# Check worker stats
docker-compose exec celery_worker celery -A app.core.celery_app inspect stats

# Purge all tasks from queue
docker-compose exec celery_worker celery -A app.core.celery_app purge

# View scheduled tasks (Beat)
docker-compose exec celery_beat celery -A app.core.celery_app inspect scheduled

# Restart worker (to pick up code changes)
docker-compose restart celery_worker

# Scale workers horizontally
docker-compose up -d --scale celery_worker=3
```

---

## 💻 Development Workflow

### Hot Reload Development

```bash
# Start in development mode (already configured)
docker-compose up -d

# Code changes automatically reload
# • FastAPI app: uvicorn with --reload
# • Celery worker: watchdog enabled (if configured)

# View reload logs
docker-compose logs -f app
```

### Making Code Changes

```bash
# 1. Edit files in your IDE/editor
# 2. Save the file
# 3. Watch the logs for reload confirmation
docker-compose logs -f app

# If changes don't reflect:
docker-compose restart app
```

### Adding New Dependencies

```bash
# 1. Add to requirements.txt
echo "new-package==1.0.0" >> requirements.txt

# 2. Rebuild the image
docker-compose build app

# 3. Restart the service
docker-compose up -d app

# 4. Verify installation
docker-compose exec app pip list | grep new-package
```

### Running Tests

```bash
# Run all tests
docker-compose exec app pytest

# Run with verbose output
docker-compose exec app pytest -v

# Run specific test file
docker-compose exec app pytest tests/test_auth.py

# Run specific test function
docker-compose exec app pytest tests/test_auth.py::test_login

# Run with coverage report
docker-compose exec app pytest --cov=app --cov-report=html

# View coverage report
# Open: htmlcov/index.html
```

### Debugging

```bash
# Add pdb breakpoint in code:
# import pdb; pdb.set_trace()

# Run service in foreground to access debugger
docker-compose stop app
docker-compose run --rm --service-ports app

# View detailed error traces
docker-compose logs app | grep -A 20 "ERROR"

# Check health status
curl http://localhost:8000/health
```

---

## 🚀 Production Deployment

### Production Configuration

#### Step 1: Create Production Environment File
```bash
# Copy and edit for production
cp .env.example .env.prod

# Edit critical production values
nano .env.prod
```

**Production .env.prod changes:**
```bash
APP_ENV=production
APP_ALLOWED_HOSTS=yourdomain.com,www.yourdomain.com

# Strong passwords
POSTGRES_PASSWORD=<very-strong-password>
SECURITY_SECRET_KEY=<cryptographically-strong-key-min-64-chars>

# External database (recommended)
DB_DATABASE_URL=postgresql+asyncpg://user:pass@your-rds.amazonaws.com:5432/biggift_prod

# External Redis (recommended)
REDIS_HOST=your-elasticache.amazonaws.com
REDIS_PORT=6379
REDIS_PASSWORD=<redis-password>

# Production CORS
SECURITY_BACKEND_CORS_ORIGINS=https://yourdomain.com

# Email SMTP (production)
EMAIL_HOST=smtp.sendgrid.net
EMAIL_PORT=587
EMAIL_USE_TLS=true
EMAIL_HOST_USER=apikey
EMAIL_HOST_PASSWORD=<sendgrid-api-key>

# AWS S3
AWS_ACCESS_KEY_ID=<your-key>
AWS_SECRET_ACCESS_KEY=<your-secret>
AWS_S3_BUCKET_NAME=biggift-production
AWS_REGION=us-east-1

# Payment Gateway
RAZORPAY_KEY_ID=<production-key>
RAZORPAY_KEY_SECRET=<production-secret>
```

#### Step 2: Build Production Images
```bash
# Build using production dockerfile target
docker-compose -f docker-compose.yml -f docker-compose.prod.yml build

# Tag image for registry
docker tag biggift_app:latest your-registry.com/biggift:v1.0.0
```

#### Step 3: Deploy to Production
```bash
# Using docker-compose (simple deployment)
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d

# Using Docker Swarm
docker stack deploy -c docker-compose.prod.yml biggift

# Using Kubernetes
# Convert docker-compose to k8s manifests with Kompose
kompose convert -f docker-compose.prod.yml
kubectl apply -f .
```

#### Step 4: Run Production Migrations
```bash
# Backup database first!
docker-compose -f docker-compose.prod.yml exec postgres pg_dump -U postgres biggift_db > backup_pre_migration.sql

# Run migrations
docker-compose -f docker-compose.prod.yml exec app alembic upgrade head

# Verify
docker-compose -f docker-compose.prod.yml exec app alembic current
```

### Production Monitoring

```bash
# Check service health
docker-compose -f docker-compose.prod.yml ps

# Monitor logs
docker-compose -f docker-compose.prod.yml logs -f --tail=100

# Check resource usage
docker stats

# API health check
curl https://yourdomain.com/health
```

### Production Scaling

```bash
# Scale Celery workers horizontally
docker-compose -f docker-compose.prod.yml up -d --scale celery_worker=5

# Scale with Docker Swarm
docker service scale biggift_celery_worker=10

# Kubernetes horizontal pod autoscaler
kubectl autoscale deployment celery-worker --min=3 --max=10 --cpu-percent=70
```

---

## 🔍 Troubleshooting

### Common Issues

#### Issue 1: Port Already in Use
```bash
# Error: Bind for 0.0.0.0:8000 failed: port is allocated

# Solution 1: Find and kill process using port
# Windows
netstat -ano | findstr :8000
taskkill /PID <PID> /F

# Linux/Mac
lsof -i :8000
kill -9 <PID>

# Solution 2: Change port in docker-compose.override.yml
ports:
  - "8001:8000"  # Use 8001 instead
```

#### Issue 2: Database Connection Failed
```bash
# Error: could not connect to server

# Check if postgres container is running
docker-compose ps postgres

# Check postgres logs
docker-compose logs postgres

# Verify health
docker-compose exec postgres pg_isready

# Restart postgres
docker-compose restart postgres

# Wait for health check
docker-compose exec app python -c "
from app.core.db import engine
import asyncio
asyncio.run(engine.connect())
print('OK')
"
```

#### Issue 3: Migration Errors
```bash
# Error: Target database is not up to date

# Check current version
docker-compose exec app alembic current

# View history
docker-compose exec app alembic history

# Force stamp (if needed)
docker-compose exec app alembic stamp head

# Retry migration
docker-compose exec app alembic upgrade head
```

#### Issue 4: Celery Worker Not Processing Tasks
```bash
# Check worker status
docker-compose logs celery_worker

# Inspect worker
docker-compose exec celery_worker celery -A app.core.celery_app inspect ping

# Check active tasks
docker-compose exec celery_worker celery -A app.core.celery_app inspect active

# Restart worker
docker-compose restart celery_worker

# Purge stuck tasks
docker-compose exec celery_worker celery -A app.core.celery_app purge
```

#### Issue 5: Out of Memory
```bash
# Check resource usage
docker stats

# Increase memory limit in docker-compose.yml
services:
  app:
    deploy:
      resources:
        limits:
          memory: 2G

# Restart services
docker-compose up -d
```

#### Issue 6: Volume Permission Errors
```bash
# Error: Permission denied

# Linux/Mac: Fix permissions
sudo chown -R $USER:$USER .

# Or run as root (not recommended)
docker-compose exec -u root app bash
```

### Complete Reset (Nuclear Option)

```bash
# Stop all services
docker-compose down

# Remove all containers, networks, volumes
docker-compose down -v

# Remove all images
docker-compose down --rmi all

# Clean up system
docker system prune -a --volumes

# Restart from scratch
docker-compose build
docker-compose up -d
docker-compose exec app alembic upgrade head
```

---

## 📚 Useful Commands Reference

### Docker Compose Quick Reference

```bash
# Start services
docker-compose up -d                              # Start in background
docker-compose up                                 # Start in foreground
docker-compose up -d --build                      # Rebuild and start
docker-compose up -d --force-recreate            # Force recreate containers

# Stop services
docker-compose stop                               # Stop all
docker-compose stop app                           # Stop specific service
docker-compose down                               # Stop and remove containers
docker-compose down -v                            # Stop and remove volumes

# Restart services
docker-compose restart                            # Restart all
docker-compose restart app                        # Restart specific service

# View status
docker-compose ps                                 # Service status
docker-compose top                                # Running processes
docker stats                                      # Resource usage

# Logs
docker-compose logs                               # All logs
docker-compose logs -f                            # Follow logs
docker-compose logs -f app                        # Follow specific service
docker-compose logs --tail=50 app                 # Last 50 lines
docker-compose logs --since 10m                   # Last 10 minutes

# Execute commands
docker-compose exec app bash                      # Bash shell
docker-compose exec app python                    # Python shell
docker-compose exec postgres psql -U postgres    # PostgreSQL shell
docker-compose exec redis redis-cli               # Redis CLI

# Build
docker-compose build                              # Build all
docker-compose build --no-cache                   # Build without cache
docker-compose build app                          # Build specific service

# Scale
docker-compose up -d --scale celery_worker=3     # Scale to 3 workers

# Config validation
docker-compose config                             # Validate config
docker-compose config --services                  # List services
```

### PostgreSQL Quick Reference

```sql
-- Connection
\c database_name                  -- Connect to database
\l                                -- List databases
\dt                               -- List tables
\d table_name                     -- Describe table
\du                               -- List users
\q                                -- Quit

-- Query
SELECT * FROM users LIMIT 10;    -- View data
SELECT COUNT(*) FROM users;      -- Count records
\x                                -- Toggle expanded display

-- Export
\copy (SELECT * FROM users) TO '/tmp/users.csv' CSV HEADER;
```

### Alembic Quick Reference

```bash
# Status
alembic current                   # Current revision
alembic history                   # Migration history
alembic heads                     # Head revisions

# Upgrade
alembic upgrade head              # Latest migration
alembic upgrade +1                # One step forward
alembic upgrade rev_id            # Specific revision

# Downgrade
alembic downgrade -1              # One step back
alembic downgrade base            # Remove all migrations

# Create
alembic revision -m "message"            # Empty migration
alembic revision --autogenerate -m "msg" # Auto-generate migration

# Testing
alembic upgrade head --sql        # Show SQL without executing
```

### Celery Quick Reference

```bash
# Inspect
celery -A app.core.celery_app inspect active      # Active tasks
celery -A app.core.celery_app inspect registered  # Registered tasks
celery -A app.core.celery_app inspect stats       # Worker stats
celery -A app.core.celery_app inspect scheduled   # Scheduled tasks
celery -A app.core.celery_app inspect reserved    # Reserved tasks

# Control
celery -A app.core.celery_app purge               # Purge all tasks
celery -A app.core.celery_app control shutdown    # Shutdown workers

# Monitor
celery -A app.core.celery_app events              # Event monitoring
```

### Redis Quick Reference

```bash
# Connect
redis-cli

# Basic commands
PING                              # Test connection
INFO                              # Server info
DBSIZE                            # Number of keys
KEYS *                            # List all keys (use carefully!)
SCAN 0                            # Better than KEYS

# Database
SELECT 0                          # Broker (Celery)
SELECT 1                          # Results (Celery)
SELECT 2                          # Cache
FLUSHDB                           # Clear current database
FLUSHALL                          # Clear all databases

# Key operations
GET key                           # Get value
SET key value                     # Set value
DEL key                           # Delete key
EXPIRE key seconds                # Set expiration
TTL key                           # Time to live

# Monitoring
MONITOR                           # Monitor commands
CLIENT LIST                       # Connected clients
```

---

## 🎓 Best Practices

### Development
- ✅ Use `.env` for local configuration
- ✅ Never commit `.env` file to version control
- ✅ Use hot reload for fast iteration
- ✅ Run tests frequently: `docker-compose exec app pytest`
- ✅ Check logs when debugging: `docker-compose logs -f app`
- ✅ Use `docker-compose exec app bash` for exploration

### Database
- ✅ Always backup before migrations
- ✅ Use soft deletes (deleted_at) instead of hard deletes
- ✅ Create indexes on frequently queried columns
- ✅ Use transactions for multi-step operations
- ✅ Monitor query performance with `EXPLAIN ANALYZE`

### Production
- ✅ Use external managed databases (AWS RDS, Cloud SQL)
- ✅ Use external Redis (AWS ElastiCache, Redis Cloud)
- ✅ Enable SSL/TLS for all connections
- ✅ Use secrets management (AWS Secrets Manager, Vault)
- ✅ Monitor with APM tools (New Relic, DataDog)
- ✅ Set up automated backups
- ✅ Use container orchestration (Kubernetes, ECS)
- ✅ Implement health checks and auto-restart
- ✅ Use CDN for static assets

### Security
- ✅ Never use default passwords
- ✅ Generate strong SECRET_KEY: `python -c "import secrets; print(secrets.token_urlsafe(32))"`
- ✅ Limit CORS origins in production
- ✅ Use HTTPS only in production
- ✅ Keep dependencies updated
- ✅ Scan for vulnerabilities: `docker scan biggift_app`

---

## 📞 Support & Resources

### Project Documentation
- `DOCKER_QUICKSTART.md` - Quick start guide
- `DOCKER_IMPLEMENTATION.md` - Implementation details
- `docs/system_architecture.md` - System architecture
- `docs/database_design.md` - Database design
- `docs/PRODUCTION_HANDBOOK.md` - Production guide

### API Documentation
- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc
- **OpenAPI JSON**: http://localhost:8000/openapi.json

### Monitoring Tools
- **Celery Flower**: http://localhost:5555
- **Health Check**: http://localhost:8000/health

### Useful Links
- Docker Documentation: https://docs.docker.com
- FastAPI Documentation: https://fastapi.tiangolo.com
- SQLAlchemy Documentation: https://docs.sqlalchemy.org
- Celery Documentation: https://docs.celeryproject.org
- PostgreSQL Documentation: https://www.postgresql.org/docs

---

## 📝 Summary

This guide covered:
- ✅ Complete project architecture and service explanation
- ✅ Step-by-step Docker setup instructions
- ✅ Comprehensive PostgreSQL database management
- ✅ Application operations and development workflow
- ✅ Production deployment strategies
- ✅ Troubleshooting common issues
- ✅ Quick reference for all major tools

**Next Steps:**
1. Start your development environment: `docker-compose up -d`
2. Access API docs: http://localhost:8000/docs
3. Explore the database: `docker-compose exec postgres psql -U postgres -d biggift_db`
4. Monitor Celery tasks: http://localhost:5555
5. Build amazing features! 🚀

---

**Document Version:** 1.0.0  
**Last Updated:** {{ current_date }}  
**Maintainer:** BigGift Development Team
