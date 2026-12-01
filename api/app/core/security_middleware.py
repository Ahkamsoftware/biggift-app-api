from starlette.middleware.base import BaseHTTPMiddleware
from fastapi import Request, Response
from app.core.config import settings


from app.core.cache import cache_service


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """
    Enhanced security headers including HSTS, CSP, and XSS protection.
    Also implements global JWT blacklisting check.
    """

    async def dispatch(self, request: Request, call_next):
        # 1. JWT Blacklist Check (Global Interceptor)
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            token = auth_header.split(" ")[1]
            # Check Redis for blacklisted token (skip if Redis unavailable)
            try:
                if await cache_service.get(f"bl_{token}"):
                    return Response(
                        content='{"detail": "Token blacklisted"}',
                        status_code=401,
                        media_type="application/json",
                    )
            except Exception:
                # If Redis is down, skip blacklist check and proceed
                pass

        # 2. Payload Size Limit (Basic protection)
        if request.method in ["POST", "PUT", "PATCH"]:
            content_length = request.headers.get("content-length")
            if content_length and int(content_length) > 10 * 1024 * 1024:  # 10MB limit
                return Response(content="Payload Too Large", status_code=413)

        response = await call_next(request)

        # 2. HSTS (Strict Transport Security)
        if settings.ENV != "local":
            response.headers["Strict-Transport-Security"] = (
                "max-age=31536000; includeSubDomains"
            )

        # 3. Standard Security Headers
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = (
            "camera=(), microphone=(), geolocation=()"
        )

        # 4. Content Security Policy (CSP)
        # Allows Swagger UI assets from CDNs
        csp = (
            "default-src 'self'; "
            "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://cdn.jsdelivr.net; "
            "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net https://fonts.googleapis.com; "
            "img-src 'self' data: https://cdn.jsdelivr.net https://fastapi.tiangolo.com; "
            "font-src 'self' https://fonts.gstatic.com; "
            "connect-src 'self'; "
            "frame-ancestors 'none';"
        )
        response.headers["Content-Security-Policy"] = csp

        return response
