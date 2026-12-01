import time
import uuid
import logging
from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import Response
from app.core.db import AsyncSessionLocal
from app.audit.service import audit_service
from app.audit.enums import AuditAction, AuditEntity
from app.core.security import verify_token

logger = logging.getLogger(__name__)


class RequestLoggingMiddleware(BaseHTTPMiddleware):
    """Middleware to inject request ID and log request metrics."""

    async def dispatch(self, request: Request, call_next):
        request_id = request.headers.get("X-Request-ID", str(uuid.uuid4()))

        # Add request_id to context for logging
        # (Using a simple approach, in production one might use contextvars)
        start_time = time.time()

        # Inject request_id into state
        request.state.request_id = request_id

        response: Response = await call_next(request)

        process_time = time.time() - start_time
        response.headers["X-Request-ID"] = request_id
        response.headers["X-Process-Time"] = str(process_time)

        # Log request summary
        logger.info(
            f"{request.method} {request.url.path} - "
            f"Status: {response.status_code} - "
            f"Duration: {process_time:.4f}s",
            extra={"request_id": request_id},
        )

        return response


class AuditMiddleware(BaseHTTPMiddleware):
    """
    Middleware to automatically log sensitive operations (POST, PUT, PATCH, DELETE).
    """

    async def dispatch(self, request: Request, call_next):
        # 1. Skip if GET or common public/utility routes
        if request.method == "GET" or request.url.path.startswith(
            (
                "/docs",
                "/redoc",
                "/health",
                "/openapi.json",
                "/api/v1/auth/login",
                "/api/v1/auth/register",
            )
        ):
            return await call_next(request)

        # 2. Extract user info from token (manually, as dependencies haven't run)
        user_id = None
        user_email = None
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            token = auth_header[7:]
            payload = verify_token(token)
            if payload:
                user_id = payload.get("user_id")
                user_email = payload.get("sub")

        # 3. Process the request
        response = await call_next(request)

        # 4. Log successful mutations (2xx status)
        if 200 <= response.status_code < 300:
            action_map = {
                "POST": AuditAction.CREATE,
                "PUT": AuditAction.UPDATE,
                "PATCH": AuditAction.UPDATE,
                "DELETE": AuditAction.DELETE,
            }
            action = action_map.get(request.method, AuditAction.UPDATE)

            # Basic entity detection based on URL path
            entity = AuditEntity.SYSTEM
            path = request.url.path.lower()
            if "order" in path:
                entity = AuditEntity.ORDER
            elif "product" in path:
                entity = AuditEntity.PRODUCT
            elif "vendor" in path:
                entity = AuditEntity.VENDOR
            elif "user" in path or "profile" in path:
                entity = AuditEntity.USER

            async with AsyncSessionLocal() as db:
                try:
                    await audit_service.log_action(
                        db=db,
                        user_id=user_id,
                        user_email=user_email,
                        action=action,
                        entity_type=entity,
                        request=request,
                        request_id=getattr(request.state, "request_id", None),
                        endpoint=request.url.path,
                    )
                    await db.commit()
                except Exception as e:
                    logger.error(f"Failed to log audit action: {str(e)}")

        return response
