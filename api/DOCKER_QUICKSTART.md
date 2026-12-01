# ==============================================================================
# Docker Quick Start Guide
# ==============================================================================

## Prerequisites
- Docker 20.10+
- Docker Compose 2.0+

## First Time Setup

### 1. Create environment file
```bash
cp .env.example .env
```

### 2. Update `.env` with your configuration
- Change `SECURITY_SECRET_KEY` to a secure random string
- Update `POSTGRES_PASSWORD` to a strong password
- Configure optional services (AWS, Email, Razorpay, Cloudinary)

### 3. Start the stack
```bash
docker-compose up -d
```

### 4. Run database migrations
```bash
docker-compose exec app alembic upgrade head
```

### 5. Verify services are running
```bash
docker-compose ps
```

Expected output:
- ✅ biggift_app - healthy
- ✅ biggift_celery_worker - healthy
- ✅ biggift_celery_beat - running
- ✅ biggift_postgres - healthy
- ✅ biggift_redis - healthy
- ✅ biggift_flower - running (dev only)

### 6. Access the application

- **API**: http://localhost:8000
- **API Docs (Swagger)**: http://localhost:8000/docs
- **API Docs (ReDoc)**: http://localhost:8000/redoc
- **Health Check**: http://localhost:8000/health
- **Celery Flower (Monitoring)**: http://localhost:5555

---

## Development Workflow

### Hot Reload
Code changes automatically reload the FastAPI app and Celery workers.

### View logs in real-time
```bash
docker-compose logs -f app
```

### Run tests
```bash
docker-compose exec app pytest
```

### Create new migration
```bash
docker-compose exec app alembic revision --autogenerate -m "Add new table"
docker-compose exec app alembic upgrade head
```

### Access Python shell with app context
```bash
docker-compose exec app python
```

### Access PostgreSQL
```bash
docker-compose exec postgres psql -U postgres -d biggift_db
```

### Access Redis CLI
```bash
docker-compose exec redis redis-cli
```

---

## Production Deployment

### 1. Configure production environment
```bash
cp .env.example .env.prod
# Edit .env.prod with production values
```

### 2. Build production images
```bash
docker-compose -f docker-compose.yml -f docker-compose.prod.yml build
```

### 3. Start production stack
```bash
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

### 4. Run migrations
```bash
docker-compose -f docker-compose.yml -f docker-compose.prod.yml exec app alembic upgrade head
```

### 5. Monitor logs
```bash
docker-compose -f docker-compose.yml -f docker-compose.prod.yml logs -f
```

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                         Frontend Network                      │
│  ┌──────────┐                                                │
│  │  NGINX   │ (Optional, Production Only)                    │
│  └────┬─────┘                                                │
│       │                                                       │
└───────┼───────────────────────────────────────────────────────┘
        │
┌───────┼───────────────────────────────────────────────────────┐
│       │                  Backend Network                      │
│  ┌────▼─────────────────────────────────────┐                │
│  │          FastAPI App (Gunicorn)          │                │
│  │    4 workers (Uvicorn Worker Class)      │                │
│  └──────┬──────────────────────────┬────────┘                │
│         │                          │                          │
│    ┌────▼──────┐           ┌───────▼────────┐               │
│    │ PostgreSQL│           │   Celery Beat   │               │
│    │ (Async)   │           │  (Scheduler)    │               │
│    └────┬──────┘           └───────┬────────┘               │
│         │                          │                          │
│    ┌────▼──────────────────────────▼────────┐               │
│    │          Redis (Broker + Cache)        │               │
│    └────┬───────────────────────────────────┘               │
│         │                                                     │
│    ┌────▼──────────────────────────┐                        │
│    │   Celery Workers (Scalable)   │                        │
│    │   - Email Queue                │                        │
│    │   - Stock Queue                │                        │
│    │   - Priority Queue             │                        │
│    └────────────────────────────────┘                        │
│                                                               │
│    ┌────────────────────────────────┐                        │
│    │   Flower (Dev Monitoring)      │                        │
│    └────────────────────────────────┘                        │
└───────────────────────────────────────────────────────────────┘
```

---

## Service Details

### FastAPI App
- **Development**: Uvicorn with hot reload
- **Production**: Gunicorn with 4 Uvicorn workers
- **Port**: 8000
- **Health Check**: `/health` endpoint
- **Auto-migrations**: On container start

### Celery Worker
- **Concurrency**: 
  - Dev: 2 workers
  - Prod: 8 workers
- **Pool**: prefork
- **Queues**: email, stock, priority
- **Auto-discovery**: Tasks from `app.tasks.*`
- **Scalable**: Use `--scale celery_worker=N`

### Celery Beat
- **Purpose**: Periodic task scheduler
- **Single instance**: Only one should run
- **Schedule**: Configured in `celery_app.py`

### PostgreSQL
- **Version**: 15-alpine (lightweight)
- **Persistence**: Named volume `postgres_data`
- **Extensions**: uuid-ossp, pg_trgm
- **Connection pooling**: Configured via SQLAlchemy

### Redis
- **Version**: 7-alpine
- **Purpose**: 
  - Celery broker (DB 0)
  - Celery results (DB 1)
  - Application cache (DB 2)
- **Persistence**: AOF enabled
- **Memory limit**: 512MB with LRU eviction

### Flower (Dev Only)
- **Purpose**: Celery task monitoring UI
- **Port**: 5555
- **Features**: Task history, worker stats, control

---

## Performance Tuning

### Celery Worker Scaling
```bash
# Dev: 2 workers
docker-compose up -d --scale celery_worker=2

# Prod: 4+ workers
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d --scale celery_worker=4
```

### PostgreSQL Connection Pool
Edit `.env`:
```
DB_POOL_SIZE=20
DB_MAX_OVERFLOW=40
```

### Redis Memory
Edit `docker-compose.yml`:
```yaml
redis:
  command: redis-server --maxmemory 1gb --maxmemory-policy allkeys-lru
```

---

## Monitoring & Health Checks

### Service Health
```bash
# All services status
docker-compose ps

# Health endpoints
curl http://localhost:8000/health
```

### Resource Usage
```bash
docker stats
```

### Celery Tasks
Open http://localhost:5555 (Flower dashboard)

---

## Backup & Restore

### Backup PostgreSQL
```bash
docker-compose exec postgres pg_dump -U postgres biggift_db > backup_$(date +%Y%m%d).sql
```

### Restore PostgreSQL
```bash
cat backup_20260215.sql | docker-compose exec -T postgres psql -U postgres -d biggift_db
```

---

## Troubleshooting

### Service won't start
```bash
# Check logs
docker-compose logs -f <service_name>

# Force recreate
docker-compose up -d --force-recreate <service_name>
```

### Database connection issues
```bash
# Test connection
docker-compose exec app python -c "from app.core.db import engine; print('Connected')"

# Check PostgreSQL logs
docker-compose logs postgres
```

### Celery tasks not running
```bash
# Check worker logs
docker-compose logs celery_worker

# Check Flower dashboard
# http://localhost:5555
```

### Out of disk space
```bash
# Remove unused volumes
docker volume prune

# Remove dangling images
docker image prune -a
```

---

## Security Checklist

- [ ] Change `SECURITY_SECRET_KEY` to a random 32+ char string
- [ ] Use strong `POSTGRES_PASSWORD`
- [ ] Configure `SECURITY_BACKEND_CORS_ORIGINS` to specific domains
- [ ] Set `APP_ALLOWED_HOSTS` to your domain(s)
- [ ] Enable SSL/TLS in NGINX for production
- [ ] Don't expose PostgreSQL/Redis ports in production
- [ ] Use Docker secrets for sensitive data in swarm mode
- [ ] Enable firewall rules on production server
- [ ] Regular security updates: `docker-compose pull && docker-compose up -d`

---

## Next Steps

1. Set up CI/CD pipeline (GitHub Actions, GitLab CI)
2. Configure monitoring (Prometheus, Grafana)
3. Set up centralized logging (ELK stack, Loki)
4. Configure SSL certificates (Let's Encrypt)
5. Set up automated backups
6. Configure alerts (PagerDuty, Slack)
7. Load testing (Locust, k6)
8. Container orchestration (Kubernetes) for large scale

---

## Support

For issues or questions:
1. Check `docker-compose logs -f`
2. Review `docker-commands.md`
3. Consult Docker documentation
4. Check application logs in `/app/logs`
