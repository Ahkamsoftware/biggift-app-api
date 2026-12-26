# from fastapi import FastAPI, HTTPException, Request, status
# from fastapi.middleware.cors import CORSMiddleware
# from fastapi.middleware.trustedhost import TrustedHostMiddleware
# from fastapi.responses import JSONResponse
# from fastapi.exceptions import RequestValidationError, ResponseValidationError
# from contextlib import asynccontextmanager
# from datetime import datetime
# from app.core.config import settings
# from app.core.security_middleware import SecurityHeadersMiddleware
# from app.core.logging import setup_logging
# from app.core.middleware import RequestLoggingMiddleware, AuditMiddleware
# from app.core.health import check_db_health, check_cloudinary_health
# from app.core.db import get_session
# from sqlalchemy.ext.asyncio import AsyncSession
# from fastapi import Depends
# import logging

# logger = logging.getLogger(__name__)

# # Import domain routers
# from app.auth.routes import router as auth_router
# from app.users.routes import router as users_router
# from app.rbac.routes import router as rbac_router
# from app.profiles.routes import router as profiles_router
# from app.vendors.routes import router as vendors_router
# # Product routers (split from mega-router)
# from app.products.routes_public import router as products_public_router
# from app.products.routes_admin import router as products_admin_router
# from app.products.routes_categories import router as products_categories_router
# from app.products.routes_images import router as products_images_router
# from app.products.routes_deprecated import router as products_deprecated_router
# # Product wizard and options routers
# from app.products.step_routes import router as products_step_router  # DEPRECATED - Vendor routes
# from app.products.admin_step_routes import router as products_admin_step_router  # NEW - Admin 4-step wizard
# from app.products.options_routes import router as product_options_router
# # Order routers (split for maintainability)
# from app.orders.routes_cart import router as orders_cart_router
# from app.orders.routes_customer import router as orders_customer_router
# from app.orders.routes_checkout import router as orders_checkout_router
# from app.orders.routes_webhooks import router as orders_webhooks_router
# from app.orders.routes_admin import router as orders_admin_router
# from app.orders.routes_disputes import router as orders_disputes_router
# # Other routers
# from app.content.routes import router as content_router
# from app.wallets.routes import router as wallets_router
# from app.themes.routes import router as themes_router
# from app.themes.additional_routes import router as theme_management_router
# from app.themes.admin_step_routes import router as theme_admin_step_router
# from app.cms.routes import router as cms_router
# from app.search.api import router as search_router
# from app.analytics.api import router as analytics_router
# from app.exports.api import router as exports_router
# from app.disputes.routes import router as disputes_router
# from app.core.settings_routes import router as settings_router
# from app.bulk_imports.api import router as bulk_imports_router
# from app.core.cache import cache_service
# from app.core.openapi_config import OPENAPI_METADATA, OPENAPI_TAGS, customize_openapi_schema


# @asynccontextmanager
# async def lifespan(app: FastAPI):
#     # Startup
#     cache_service.initialize()
#     yield
#     # Shutdown
#     await cache_service.close()


# app = FastAPI(
#     title=OPENAPI_METADATA["title"],
#     version=OPENAPI_METADATA["version"],
#     description=OPENAPI_METADATA["description"],
#     contact=OPENAPI_METADATA["contact"],
#     license_info=OPENAPI_METADATA["license_info"],
#     terms_of_service=OPENAPI_METADATA["terms_of_service"],
#     docs_url="/docs",
#     redoc_url="/redoc",
#     openapi_tags=OPENAPI_TAGS,
#     lifespan=lifespan,
# )

# # ---------------- Logging ----------------
# setup_logging()
# app.add_middleware(RequestLoggingMiddleware)
# app.add_middleware(AuditMiddleware)

# # ---------------- Trusted Hosts ----------------
# app.add_middleware(
#     TrustedHostMiddleware,
#     allowed_hosts=settings.ALLOWED_HOSTS or ["localhost", "127.0.0.1", "*"],
# )

# # ---------------- CORS ----------------
# if settings.BACKEND_CORS_ORIGINS:
#     app.add_middleware(
#         CORSMiddleware,
#         allow_origins=[str(origin) for origin in settings.BACKEND_CORS_ORIGINS],
#         allow_credentials=True,
#         allow_methods=["*"],
#         allow_headers=["*"],
#     )

# # Set up Custom Security Headers Middleware
# app.add_middleware(SecurityHeadersMiddleware)


# # ============================================================================
# # Exception Handlers - Ensure proper error response formatting
# # ============================================================================

# @app.exception_handler(HTTPException)
# async def http_exception_handler(request: Request, exc: HTTPException):
#     """Handle HTTP exceptions with proper JSON formatting."""
#     return JSONResponse(
#         status_code=exc.status_code,
#         content={
#             "error": exc.detail,
#             "status_code": exc.status_code,
#             "path": str(request.url.path),
#         },
#     )


# @app.exception_handler(RequestValidationError)
# async def validation_exception_handler(request: Request, exc: RequestValidationError):
#     """Handle validation errors with clear formatting."""
#     errors = []
#     for error in exc.errors():
#         errors.append({
#             "field": ".".join(str(x) for x in error["loc"][1:]),  # Skip 'body'
#             "message": error["msg"],
#             "type": error["type"],
#         })

#     return JSONResponse(
#         status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
#         content={
#             "error": "Validation failed",
#             "details": errors,
#             "status_code": 422,
#             "path": str(request.url.path),
#         },
#     )


# @app.exception_handler(ResponseValidationError)
# async def response_validation_exception_handler(request: Request, exc: ResponseValidationError):
#     """Handle response validation errors (usually indicates server-side issue)."""
#     logger.exception(f"Response validation error on {request.method} {request.url.path}: {exc}")

#     return JSONResponse(
#         status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
#         content={
#             "error": "Server error: Invalid response format",
#             "status_code": 500,
#             "path": str(request.url.path),
#         },
#     )


# @app.exception_handler(Exception)
# async def general_exception_handler(request: Request, exc: Exception):
#     """Handle unexpected errors gracefully."""
#     logger.exception(f"Unhandled exception on {request.method} {request.url.path}: {exc}")

#     return JSONResponse(
#         status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
#         content={
#             "error": "An internal server error occurred",
#             "status_code": 500,
#             "path": str(request.url.path),
#         },
#     )


# # Include routers
# # Note: Individual endpoints may override these tags for better categorization
# app.include_router(auth_router, prefix=f"{settings.API_V1_STR}/auth")  # Tags set per endpoint
# app.include_router(users_router, prefix=f"{settings.API_V1_STR}/users", tags=["ADMIN - USERS"])
# app.include_router(rbac_router, prefix=f"{settings.API_V1_STR}/rbac", tags=["ADMIN - RBAC"])
# app.include_router(
#     profiles_router, prefix=f"{settings.API_V1_STR}/profiles", tags=["CUSTOMER - PROFILE"]
# )
# app.include_router(
#     vendors_router, prefix=f"{settings.API_V1_STR}/vendors", tags=["ADMIN - VENDORS", "PUBLIC - VENDORS"]
# )
# # Product routers (split for maintainability)
# app.include_router(
#     products_public_router, prefix=f"{settings.API_V1_STR}/products", tags=["PUBLIC - PRODUCTS"]
# )
# app.include_router(
#     products_admin_router, prefix=f"{settings.API_V1_STR}/products", tags=["ADMIN - PRODUCTS"]
# )
# app.include_router(
#     products_categories_router, prefix=f"{settings.API_V1_STR}/products", tags=["ADMIN - PRODUCTS"]
# )
# app.include_router(
#     products_images_router, prefix=f"{settings.API_V1_STR}/products", tags=["ADMIN - PRODUCTS"]
# )
# app.include_router(
#     products_deprecated_router, prefix=f"{settings.API_V1_STR}/products", tags=["VENDOR - PRODUCTS"], deprecated=True
# )
# # Product wizard and options routers
# app.include_router(
#     products_step_router, prefix=f"{settings.API_V1_STR}/products", tags=["VENDOR - PRODUCTS"], deprecated=True  # Vendor routes deprecated
# )
# app.include_router(
#     products_admin_step_router, prefix=f"{settings.API_V1_STR}", tags=["ADMIN - PRODUCTS"]
# )
# app.include_router(
#     product_options_router, prefix=f"{settings.API_V1_STR}/products", tags=["ADMIN - PRODUCTS"]
# )
# # Order routers (split for maintainability)
# app.include_router(
#     orders_cart_router, prefix=f"{settings.API_V1_STR}/orders", tags=["CUSTOMER - CART"]
# )
# app.include_router(
#     orders_customer_router, prefix=f"{settings.API_V1_STR}/orders", tags=["CUSTOMER - ORDERS"]
# )
# app.include_router(
#     orders_checkout_router, prefix=f"{settings.API_V1_STR}/orders", tags=["CUSTOMER - CHECKOUT"]
# )
# app.include_router(
#     orders_webhooks_router, prefix=f"{settings.API_V1_STR}/orders", tags=["SYSTEM - WEBHOOKS", "ADMIN - ORDERS"]
# )
# app.include_router(
#     orders_admin_router, prefix=f"{settings.API_V1_STR}/orders", tags=["ADMIN - ORDERS"]
# )
# app.include_router(
#     orders_disputes_router, prefix=f"{settings.API_V1_STR}/orders", tags=["ADMIN - ORDERS", "CUSTOMER - RETURNS"]
# )
# app.include_router(
#     content_router, prefix=f"{settings.API_V1_STR}/content", tags=["ADMIN - CONTENT"]
# )
# app.include_router(
#     wallets_router, prefix=f"{settings.API_V1_STR}/wallets", tags=["CUSTOMER - WALLET"]
# )

# # Wallet Public Routes
# from app.wallets.public_routes import router as wallet_public_router

# app.include_router(wallet_public_router)  # Already has /api/v1/wallets prefix and tags

# # Payment Routes
# from app.orders.payment_routes import router as payment_router

# app.include_router(payment_router)  # Already has /api/v1/payments prefix and tags

# app.include_router(themes_router, prefix=f"{settings.API_V1_STR}", tags=["SYSTEM - THEMES"])
# app.include_router(theme_admin_step_router, prefix=f"{settings.API_V1_STR}", tags=["ADMIN - THEMES"])
# app.include_router(
#     theme_management_router, prefix=f"{settings.API_V1_STR}", tags=["SYSTEM - THEMES"]
# )
# app.include_router(cms_router, prefix=f"{settings.API_V1_STR}", tags=["ADMIN - CONTENT"])
# app.include_router(search_router)  # Already has /api/v1/search prefix and tags
# app.include_router(analytics_router)  # Already has /api/v1/analytics prefix and tags
# app.include_router(exports_router)  # Already has /api/v1/exports prefix and tags
# app.include_router(disputes_router, prefix=f"{settings.API_V1_STR}", tags=["ADMIN - ORDERS"])
# app.include_router(
#     settings_router, prefix=f"{settings.API_V1_STR}/admin/settings", tags=["ADMIN - SETTINGS"]
# )
# app.include_router(bulk_imports_router, prefix=f"{settings.API_V1_STR}")  # Has its own tags

# # User Address Routes
# from app.users.address_routes import router as user_addresses_router

# app.include_router(
#     user_addresses_router,
#     prefix=f"{settings.API_V1_STR}/users/addresses",
#     tags=["CUSTOMER - PROFILE"],
# )

# # Wishlist Routes
# from app.wishlists.routes import router as wishlists_router

# app.include_router(
#     wishlists_router, prefix=f"{settings.API_V1_STR}/wishlists", tags=["CUSTOMER - WISHLIST"]
# )

# # Favorites Routes (Profile Integration)
# from app.profiles.favorites_routes import router as favorites_router

# app.include_router(
#     favorites_router, prefix=f"{settings.API_V1_STR}", tags=["CUSTOMER - WISHLIST"]
# )

# # Profile Mock Routes (Temporary Compatibility)
# from app.profiles.mock_profile_routes import router as mock_profile_router

# app.include_router(mock_profile_router, prefix="", tags=["SYSTEM - DEPRECATED"])

# # Newsletter Routes
# from app.newsletter.routes import router as newsletter_router

# app.include_router(
#     newsletter_router, prefix=f"{settings.API_V1_STR}/newsletter", tags=["PUBLIC - CONTENT"]
# )

# # Banner Routes
# from app.banners.routes import router as banners_router
# from app.banners.public_routes import router as public_banners_router

# app.include_router(banners_router, prefix=f"{settings.API_V1_STR}", tags=["ADMIN - CONTENT"])
# app.include_router(public_banners_router, prefix=f"{settings.API_V1_STR}", tags=["PUBLIC - CONTENT"])

# # Product Request Routes
# from app.product_requests.vendor_routes import router as vendor_product_requests_router
# from app.product_requests.admin_routes import router as admin_product_requests_router

# app.include_router(vendor_product_requests_router, prefix=f"{settings.API_V1_STR}", tags=["VENDOR - REQUESTS"])
# app.include_router(admin_product_requests_router, prefix=f"{settings.API_V1_STR}", tags=["ADMIN - PRODUCTS"])


# @app.get("/health")
# async def health_check(db: AsyncSession = Depends(get_session)):
#     """
#     Deep health check for production readiness.

#     Returns:
#     - 200 OK: All critical systems operational
#     - 503 Service Unavailable: One or more critical systems down
#     """
#     db_health = await check_db_health(db)
#     cloudinary_health = await check_cloudinary_health()

#     # P0 ENHANCEMENT: Add cache health check
#     cache_health = {"status": "healthy", "message": "Connected"}
#     try:
#         await cache_service.set("health_check_test", "ok", ttl=10)
#         test_value = await cache_service.get("health_check_test")
#         if test_value != "ok":
#             cache_health = {"status": "degraded", "message": "Cache read/write mismatch"}
#     except Exception as e:
#         cache_health = {"status": "unhealthy", "message": f"Cache error: {str(e)}"}

#     overall_healthy = all(
#         h["status"] in ["healthy", "disabled"]
#         for h in [db_health, cloudinary_health, cache_health]
#     )

#     return JSONResponse(
#         status_code=200 if overall_healthy else 503,
#         content={
#             "status": "ok" if overall_healthy else "degraded",
#             "timestamp": datetime.utcnow().isoformat(),
#             "project": settings.PROJECT_NAME,
#             "services": {
#                 "database": db_health,
#                 "cloudinary": cloudinary_health,
#                 "cache": cache_health,
#             },
#         }
#     )


# @app.get("/health/live", tags=["System"])
# async def liveness_probe():
#     """
#     Liveness probe for Kubernetes/Docker.
#     Returns 200 if application process is running.
#     """
#     return {
#         "status": "alive",
#         "timestamp": datetime.utcnow().isoformat(),
#         "service": settings.PROJECT_NAME
#     }


# @app.get("/health/ready", tags=["System"])
# async def readiness_probe(db: AsyncSession = Depends(get_session)):
#     """
#     Readiness probe for Kubernetes/Docker.
#     Returns 200 only if ready to serve traffic (database accessible).
#     """
#     try:
#         from sqlalchemy import text
#         await db.execute(text("SELECT 1"))
#         return {
#             "status": "ready",
#             "timestamp": datetime.utcnow().isoformat()
#         }
#     except Exception as e:
#         return JSONResponse(
#             status_code=503,
#             content={
#                 "status": "not_ready",
#                 "error": str(e),
#                 "timestamp": datetime.utcnow().isoformat()
#             }
#         )


# # ============================================================================
# # Custom OpenAPI Schema Generation
# # ============================================================================


# def custom_openapi():
#     """Generate enhanced OpenAPI schema with enterprise documentation."""
#     if app.openapi_schema:
#         return app.openapi_schema

#     # Generate base schema using FastAPI's generator
#     from fastapi.openapi.utils import get_openapi

#     openapi_schema = get_openapi(
#         title=app.title,
#         version=app.version,
#         description=app.description,
#         routes=app.routes,
#         tags=app.openapi_tags,
#         servers=app.servers,
#     )

#     # Apply customizations
#     openapi_schema = customize_openapi_schema(openapi_schema)

#     # Cache the schema
#     app.openapi_schema = openapi_schema
#     return app.openapi_schema


# # Apply custom OpenAPI schema
# app.openapi = custom_openapi
"""
BigGift FastAPI Application - Main Entry Point

Clean, minimal bootstrap file following production-grade architecture.

Architecture:
- Core infrastructure: app/core/*
- Domain modules: app/{domain}/
- Cross-cutting concerns: Separated into dedicated modules

Responsibilities:
1. Create FastAPI instance
2. Configure middleware
3. Register exception handlers
4. Include routers
5. Attach lifespan events
6. Customize OpenAPI schema

What this file DOES NOT do:
- Database initialization (in core/database.py)
- Redis setup (in core/redis.py)
- Celery configuration (in core/celery_app.py)
- Business logic (in services/)
- Inline exception definitions (in core/exception_handlers.py)
"""

from fastapi import FastAPI

from app.core.config import settings
from app.core.openapi_config import (
    OPENAPI_METADATA,
    OPENAPI_TAGS,
    customize_openapi_schema,
)
from app.core.lifespan import lifespan
from app.core.middleware_setup import configure_middleware
from app.core.exception_handlers import register_exception_handlers
from app.core.router_config import register_routers
from app.core.health_routes import router as health_router
from app.core.utc import UTCJSONResponse
from app.core.csp_report import router as csp_report_router


# ============================================================================
# FastAPI Application Instance
# ============================================================================

app = FastAPI(
    title=OPENAPI_METADATA["title"],
    version=OPENAPI_METADATA.get("version", "1.0.0"),
    description=OPENAPI_METADATA.get("description", ""),
    openapi_tags=OPENAPI_TAGS,
    lifespan=lifespan,
    # Every JSON response marks zone-less (UTC) timestamps with "Z".
    default_response_class=UTCJSONResponse,
    swagger_ui_parameters={"docExpansion": "none"},
    # API documentation is not exposed in production.
    docs_url="/docs" if settings.ENV.value != "production" else None,
    redoc_url="/redoc" if settings.ENV.value != "production" else None,
    openapi_url="/openapi.json" if settings.ENV.value != "production" else None,
)


# ============================================================================
# Middleware Configuration
# ============================================================================

configure_middleware(app)


# ============================================================================
# Exception Handlers
# ============================================================================

register_exception_handlers(app)


# ============================================================================
# Health Check Endpoints
# ============================================================================

# Include health checks before API routers (appears first in docs)
app.include_router(health_router)
app.include_router(csp_report_router)


# ============================================================================
# API Routers
# ============================================================================

register_routers(app)


# Local development only: serve uploads saved to ./media when AWS is not configured
from app.core.s3_service import LOCAL_MEDIA_DIR, local_media_enabled  # noqa: E402

if local_media_enabled():
    import mimetypes

    from fastapi.staticfiles import StaticFiles

    mimetypes.add_type("image/webp", ".webp")
    LOCAL_MEDIA_DIR.mkdir(parents=True, exist_ok=True)
    app.mount("/media", StaticFiles(directory=str(LOCAL_MEDIA_DIR)), name="local-media")


# ============================================================================
# Custom OpenAPI Schema
# ============================================================================


def custom_openapi():
    """
    Generate enhanced OpenAPI schema with enterprise documentation.
    Schema is generated once and cached for performance.
    """
    if app.openapi_schema:
        return app.openapi_schema

    from fastapi.openapi.utils import get_openapi

    openapi_schema = get_openapi(
        title=app.title,
        version=app.version,
        description=app.description,
        routes=app.routes,
        tags=app.openapi_tags,
        servers=app.servers,
    )

    # Apply enterprise customizations
    openapi_schema = customize_openapi_schema(openapi_schema)

    # Cache the schema
    app.openapi_schema = openapi_schema
    return app.openapi_schema


# Apply custom OpenAPI generator
app.openapi = custom_openapi


# ============================================================================
# Application Ready
# ============================================================================

# This file should have ~120 lines of clean, declarative code.
# All implementation details are in their respective modules.
