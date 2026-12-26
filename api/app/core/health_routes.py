"""
Health Check Endpoints

Kubernetes/Docker health check endpoints and deep health monitoring.
Separated from main.py for cleaner application bootstrap.
"""

from fastapi import APIRouter, Depends
# UTC-aware JSONResponse: zone-less timestamps are sent as explicit UTC.
from app.core.utc import UTCJSONResponse as JSONResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text
from datetime import datetime

from app.core.db import get_session
from app.core.health import check_db_health, check_cloudinary_health
from app.core.cache import cache_service
from app.core.config import settings

router = APIRouter(prefix="/health", tags=["SYSTEM - HEALTH"])


@router.get("", summary="Health Check")
async def health_check(db: AsyncSession = Depends(get_session)):
    """Deep health check for database, Cloudinary, and Redis cache."""
    db_health = await check_db_health(db)
    cloudinary_health = await check_cloudinary_health()
    
    # Cache health check
    cache_health = {"status": "healthy", "message": "Connected"}
    try:
        await cache_service.set("health_check_test", "ok", ttl=10)
        test_value = await cache_service.get("health_check_test")
        if test_value != "ok":
            cache_health = {"status": "degraded", "message": "Cache read/write mismatch"}
    except Exception as e:
        cache_health = {"status": "unhealthy", "message": f"Cache error: {e}" if settings.is_local else "Cache error"}

    overall_healthy = all(
        h["status"] in ["healthy", "disabled"] 
        for h in [db_health, cloudinary_health, cache_health]
    )

    return JSONResponse(
        status_code=200 if overall_healthy else 503,
        content={
            "status": "ok" if overall_healthy else "degraded",
            "timestamp": datetime.utcnow().isoformat(),
            "project": settings.PROJECT_NAME,
            "services": {
                "database": db_health,
                "cloudinary": cloudinary_health,
                "cache": cache_health,
            },
        }
    )


@router.get("/live", summary="Liveness Probe")
async def liveness_probe():
    """Liveness probe to verify application process is running."""
    return {
        "status": "alive",
        "timestamp": datetime.utcnow().isoformat(),
        "service": settings.PROJECT_NAME
    }


@router.get("/ready", summary="Readiness Probe")
async def readiness_probe(db: AsyncSession = Depends(get_session)):
    """Readiness probe to verify database accessibility."""
    try:
        await db.execute(text("SELECT 1"))
        return {
            "status": "ready",
            "timestamp": datetime.utcnow().isoformat()
        }
    except Exception as e:
        return JSONResponse(
            status_code=503,
            content={
                "status": "not_ready",
                "error": str(e) if settings.is_local else "unavailable",
                "timestamp": datetime.utcnow().isoformat()
            }
        )
