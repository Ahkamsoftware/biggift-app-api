"""
Middleware Configuration

Centralizes all middleware registration and configuration.
Separates cross-cutting concerns from main application bootstrap.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware

from app.core.config import settings
from app.core.logging import setup_logging
from app.core.middleware import RequestLoggingMiddleware, AuditMiddleware
from app.core.security_middleware import SecurityHeadersMiddleware


def configure_middleware(app: FastAPI) -> None:
    """
    Configure all application middleware in correct order.
    
    Middleware execution order (outer to inner):
    1. TrustedHostMiddleware - Host validation (security)
    2. CORS - Cross-origin resource sharing
    3. SecurityHeadersMiddleware - Security headers (CSP, HSTS, etc.)
    4. RequestLoggingMiddleware - Request ID and timing
    5. AuditMiddleware - Automatic audit logging
    
    Args:
        app: FastAPI application instance
    """
    
    # ============ Logging Setup ============
    # Must run before middleware to ensure loggers are configured
    setup_logging()
    
    # ============ Trusted Hosts (Security Layer 1) ============
    # Prevents host header injection attacks
    app.add_middleware(
        TrustedHostMiddleware,
        allowed_hosts=settings.ALLOWED_HOSTS or ["localhost", "127.0.0.1", "*"],
    )
    
    # ============ CORS (Cross-Origin) ============
    # Configure CORS for frontend access
    if settings.BACKEND_CORS_ORIGINS:
        app.add_middleware(
            CORSMiddleware,
            allow_origins=[str(origin) for origin in settings.BACKEND_CORS_ORIGINS],
            # Origins are an explicit list (never "*" in production — enforced in
            # config.py). Credentials stay enabled: the SPA sends a bearer token and
            # some flows rely on the credentialed CORS mode. Methods/headers are
            # locked to what the web app actually sends.
            allow_credentials=True,
            allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
            allow_headers=["Content-Type", "Authorization", "X-Idempotency-Key", "X-Request-ID"],
        )
    
    # ============ Security Headers (Security Layer 2) ============
    # Add security headers: CSP, X-Frame-Options, etc.
    app.add_middleware(SecurityHeadersMiddleware)
    
    # ============ Request Logging ============
    # Inject request ID and log request metrics
    app.add_middleware(RequestLoggingMiddleware)
    
    # ============ Audit Logging ============
    # Automatically log sensitive operations (mutations)
    app.add_middleware(AuditMiddleware)
