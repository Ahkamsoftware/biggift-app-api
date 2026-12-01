# Docker Commands Reference

## Development

### Start all services (with hot reload)
```bash
docker-compose up -d
```

### View logs
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f app
docker-compose logs -f celery_worker
docker-compose logs -f postgres
```

### Stop all services
```bash
docker-compose down
```

### Rebuild containers
```bash
docker-compose up -d --build
```

### Scale Celery workers
```bash
docker-compose up -d --scale celery_worker=3
```

### Run database migrations
```bash
docker-compose exec app alembic upgrade head
```

### Access container shell
```bash
docker-compose exec app bash
docker-compose exec postgres psql -U postgres -d biggift_db
```

### Monitor Celery tasks (Flower)
```bash
# Open http://localhost:5555 in browser
```

---

## Production

### Build production images
```bash
docker-compose -f docker-compose.yml -f docker-compose.prod.yml build
```

### Start production stack
```bash
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

### View production logs
```bash
docker-compose -f docker-compose.yml -f docker-compose.prod.yml logs -f
```

### Scale Celery workers in production
```bash
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d --scale celery_worker=4
```

### Stop production stack
```bash
docker-compose -f docker-compose.yml -f docker-compose.prod.yml down
```

---

## Database Management

### Create database backup
```bash
docker-compose exec postgres pg_dump -U postgres biggift_db > backup.sql
```

### Restore database
```bash
cat backup.sql | docker-compose exec -T postgres psql -U postgres -d biggift_db
```

### Reset database (DANGER!)
```bash
docker-compose down -v  # Removes volumes
docker-compose up -d
docker-compose exec app alembic upgrade head
```

---

## Cleaning Up

### Remove stopped containers
```bash
docker-compose down
```

### Remove containers and volumes
```bash
docker-compose down -v
```

### Remove all unused Docker resources
```bash
docker system prune -a --volumes
```

---

## Health Checks

### Check service health
```bash
docker-compose ps
```

### Test API health endpoint
```bash
curl http://localhost:8000/health
```

### Test database connection
```bash
docker-compose exec app python -c "from app.core.db import get_session; print('DB OK')"
```

---

## Troubleshooting

### View container resource usage
```bash
docker stats
```

### Inspect container
```bash
docker-compose exec app env
docker inspect biggift_app
```

### Check network connectivity
```bash
docker-compose exec app ping postgres
docker-compose exec app ping redis
```

### Force recreate containers
```bash
docker-compose up -d --force-recreate
```

---

## CI/CD

### Tag and push production image
```bash
docker tag biggift-api:latest registry.example.com/biggift-api:v1.0.0
docker push registry.example.com/biggift-api:v1.0.0
```

### Pull and deploy on production server
```bash
docker pull registry.example.com/biggift-api:v1.0.0
VERSION=v1.0.0 docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```
