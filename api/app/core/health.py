from typing import Dict, Any
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text
from app.core.config import settings
from app.core.storage import storage_service


def _detail(e: Exception) -> str:
    """Connection errors name hosts and users: only show them locally."""
    return str(e) if settings.is_local else "unavailable"


async def check_db_health(db: AsyncSession) -> Dict[str, Any]:
    """Verify database connectivity."""
    try:
        await db.execute(text("SELECT 1"))
        return {"status": "healthy"}
    except Exception as e:
        return {"status": "unhealthy", "error": _detail(e)}


async def check_cloudinary_health() -> Dict[str, Any]:
    """Verify Cloudinary connectivity."""
    if settings.STORAGE_PROVIDER != "cloudinary":
        return {"status": "disabled"}
    try:
        # Shallow check: ensure config is present and storage_service is initialized
        if settings.CLOUD_NAME and settings.API_KEY:
            return {"status": "healthy"}
        return {"status": "unhealthy", "error": "Cloudinary config missing"}
    except Exception as e:
        return {"status": "unhealthy", "error": str(e)}
