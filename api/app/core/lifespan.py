"""
Application Lifespan Management

Handles startup and shutdown logic for the FastAPI application.
Centralizes initialization and cleanup of external services.
"""

from contextlib import asynccontextmanager
from fastapi import FastAPI
import logging

from app.core.cache import cache_service
from app.core.redis import redis_manager
from app.core.db import engine, AsyncSessionLocal
from app.core.config import settings
from app.users.models import User
from app.profiles.models import AdminProfile
from app.users.enums import UserType, UserStatus
from app.core.security import get_password_hash
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
import traceback

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Application lifespan context manager.
    
    Startup:
    - Initialize Redis cache connection
    - Log application startup
    
    Shutdown:
    - Close Redis connections gracefully
    - Close database connection pool
    """
    # ============ Startup ============
    logger.info("🚀 Starting BigGift Application...")

    # Network Diagnostic Check
    try:
        import socket
        host = settings.DATABASE_URL.split("@")[-1].split(":")[0].split("/")[0]
        logger.info(f"🔍 Diagnostic: Resolving host {host}...")
        ip = socket.gethostbyname(host)
        logger.info(f"✅ Diagnostic: Host {host} resolved to {ip}")
    except Exception as ne:
        logger.error(f"❌ Diagnostic: Network resolution failed for current host: {ne}")
    
    # Initialize Super Admin if configured
    async with AsyncSessionLocal() as db:
        try:
            await init_super_admin(db)
        except Exception as e:
            logger.error(f"❌ Failed to initialize super admin: {e}")

    try:
        # Initialize Redis/Cache
        redis_manager.initialize()
        cache_service.initialize()
        logger.info("✅ Redis and Cache services initialized")
    except Exception as e:
        logger.warning(f"⚠️ Cache service initialization failed: {e}")
    
    logger.info("✅ Application startup complete")
    
    # ============ Yield (App Running) ============
    yield
    
    # ============ Shutdown ============
    logger.info("🛑 Shutting down BigGift Application...")
    
    try:
        # Close cache and redis connections
        await cache_service.close()
        await redis_manager.close()
        logger.info("✅ Cache and Redis services closed")
    except Exception as e:
        logger.error(f"❌ Error closing cache: {e}")
    
    try:
        # Close database connection pool
        await engine.dispose()
        logger.info("✅ Database connection pool closed")
    except Exception as e:
        logger.error(f"❌ Error closing database: {e}")
    
    logger.info("✅ Application shutdown complete")


async def init_super_admin(db):
    """
    Initialize super admin user from environment variables if not exists.
    """
    email = settings.SUPERADMIN_EMAIL
    password = settings.SUPERADMIN_PASSWORD

    if not email or not password:
        logger.warning("⚠️ SUPERADMIN_EMAIL or SUPERADMIN_PASSWORD not set. Skipping...")
        return

    # Check if user exists
    result = await db.execute(select(User).where(User.email == email))
    user = result.scalar_one_or_none()

    if user:
        logger.info(f"ℹ️ Super admin '{email}' already exists.")
        return

    logger.info(f"👤 Creating super admin user: {email}...")
    try:
        new_user = User(
            email=email,
            password_hash=get_password_hash(password),
            user_type=UserType.SUPER_ADMIN,
            status=UserStatus.ACTIVE,
            is_superuser=True,
        )
        db.add(new_user)
        await db.flush()  # Get user ID

        # Create required AdminProfile
        new_profile = AdminProfile(
            user_id=new_user.id,
            display_name="System Super Admin",
        )
        db.add(new_profile)

        await db.commit()
        logger.info(f"✅ Super admin '{email}' and profile created successfully.")
    except IntegrityError:
        # Another worker process seeded it first.
        await db.rollback()
    except Exception as e:
        await db.rollback()
        logger.error(f"❌ Error creating super admin: {str(e)}")
        logger.error(f"Traceback: {traceback.format_exc()}")
        raise
