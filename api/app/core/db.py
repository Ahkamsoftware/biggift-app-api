import logging
from typing import AsyncGenerator, Any
from urllib.parse import urlparse
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlalchemy.orm import declarative_base
from app.core.config import settings

# Database configuration
engine_kwargs: dict[str, Any] = {
    "echo": settings.is_local,
}

def create_insecure_ssl_context():
    import ssl
    ctx = ssl.create_default_context()
    ctx.check_hostname = False
    ctx.verify_mode = ssl.CERT_NONE
    return ctx

# Local container/loopback hosts that do NOT need SSL
_LOCAL_HOSTS = {"localhost", "127.0.0.1", "postgres", "db", "database"}

def _is_local_postgres(url: str) -> bool:
    """Return True when connecting to local/container or Railway internal postgres (no SSL needed)."""
    try:
        host = urlparse(url.replace("+asyncpg", "")).hostname or ""
        return host in _LOCAL_HOSTS or host.endswith(".railway.internal")
    except Exception:
        return False

# Add PostgreSQL-specific arguments only if using PostgreSQL
if settings.DATABASE_URL.startswith("postgresql"):
    connect_args: dict[str, Any] = {"command_timeout": settings.DB_TIMEOUT}

    if _is_local_postgres(settings.DATABASE_URL):
        # Local Docker postgres: no SSL, prepared statement cache is fine
        connect_args["ssl"] = False
    else:
        # Cloud / Supabase via PgBouncer: insecure SSL + disable prepared statement cache
        connect_args["ssl"] = create_insecure_ssl_context()
        connect_args["prepared_statement_cache_size"] = 0
        connect_args["statement_cache_size"] = 0

    engine_kwargs.update(
        {
            "pool_size": settings.DB_POOL_SIZE,
            "max_overflow": settings.DB_MAX_OVERFLOW,
            "connect_args": connect_args,
        }
    )

# Create Async Engines
database_url = (settings.RUNTIME_DATABASE_URL or settings.DATABASE_URL).strip()
if not settings.RUNTIME_DATABASE_URL and not settings.is_local:
    logging.getLogger(__name__).warning("APP_DATABASE_URL is not set: the app is connected as the database owner")

# Ensure we use the async driver
if database_url.startswith("postgresql://"):
    database_url = database_url.replace("postgresql://", "postgresql+asyncpg://", 1)
elif database_url.startswith("postgres://"):
    database_url = database_url.replace("postgres://", "postgresql+asyncpg://", 1)

engine = create_async_engine(database_url, **engine_kwargs)

engine_replica = None
if settings.DATABASE_URL_READ_REPLICA:
    engine_replica = create_async_engine(
        settings.DATABASE_URL_READ_REPLICA, **engine_kwargs
    )

# Zone-less timestamp columns hold UTC: accept aware datetimes on write.
from app.core.utc import install_utc_timestamp_codec

install_utc_timestamp_codec(engine)
if engine_replica is not None:
    install_utc_timestamp_codec(engine_replica)

from sqlalchemy.orm import Session


class RoutingSession(Session):
    def get_bind(
        self,
        mapper=None,
        clause=None,
        bind=None,
        _sa_skip_events=None,
        _sa_skip_for_unsupported_ops=None,
        **kw
    ):
        if self._flushing or not engine_replica:
            return engine.sync_engine
        return engine_replica.sync_engine


# Async Session Factory
AsyncSessionLocal = async_sessionmaker(
    sync_session_class=RoutingSession,
    autoflush=False,
    expire_on_commit=False,
)

Base = declarative_base()


async def get_session() -> AsyncGenerator[AsyncSession, None]:
    """
    Dependency to provide an async database session.
    Ensures safe closing of session after request.
    """
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()


# --- DEPRECATED: Sync support removed in Phase 1 stabilization ---
# All services must now use get_session() dependency for AsyncSession.
