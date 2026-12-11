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


# Only real mutations are audited. OPTIONS (CORS preflight) and HEAD carry no
# credentials and change nothing; logging them flooded the audit trail with
# anonymous "UPDATE" rows for every read-only page load.
_AUDITED_METHODS = {
    "POST": AuditAction.CREATE,
    "PUT": AuditAction.UPDATE,
    "PATCH": AuditAction.UPDATE,
    "DELETE": AuditAction.DELETE,
}

_AUDIT_SKIP_PREFIXES = (
    "/docs",
    "/redoc",
    "/health",
    "/openapi.json",
    "/api/v1/auth/login",
    "/api/v1/auth/register",
    "/api/v1/auth/refresh",
)

# URL segment -> audited entity. Checked from the end of the path so that
# /admin/vendors/5/products resolves to PRODUCT, not VENDOR.
_SEGMENT_ENTITIES = {
    "orders": AuditEntity.ORDER,
    "order": AuditEntity.ORDER,
    "products": AuditEntity.PRODUCT,
    "product": AuditEntity.PRODUCT,
    "product-requests": AuditEntity.PRODUCT,
    "categories": AuditEntity.CATEGORY,
    "vendors": AuditEntity.VENDOR,
    "vendor": AuditEntity.VENDOR,
    "brandstore": AuditEntity.VENDOR,
    "users": AuditEntity.USER,
    "employees": AuditEntity.USER,
    "profile": AuditEntity.USER,
    "banners": AuditEntity.BANNER,
    "settings": AuditEntity.CONFIGURATION,
    "rbac": AuditEntity.RBAC,
    "roles": AuditEntity.RBAC,
    "permissions": AuditEntity.RBAC,
    "enquiries": AuditEntity.ENQUIRY,
    "leads": AuditEntity.ENQUIRY,
    "wallet": AuditEntity.WALLET,
    "wallets": AuditEntity.WALLET,
    "vouchers": AuditEntity.VOUCHER,
    "voucher": AuditEntity.VOUCHER,
}


# Trailing action segments (POST /vendors/5/approve) say more than the method.
_ACTION_SEGMENTS = {
    "approve": AuditAction.APPROVE,
    "reject": AuditAction.REJECT,
    "export": AuditAction.EXPORT,
    "import": AuditAction.IMPORT,
    "bulk-import": AuditAction.IMPORT,
    "top-up": AuditAction.TOP_UP,
    "topup": AuditAction.TOP_UP,
    "transfer": AuditAction.TRANSFER,
    "redeem": AuditAction.REDEEM,
}


def resolve_audit_action(method_action: AuditAction, path: str) -> AuditAction:
    segments = [seg for seg in path.lower().split("/") if seg]
    if segments and segments[-1] in _ACTION_SEGMENTS:
        return _ACTION_SEGMENTS[segments[-1]]
    return method_action


def resolve_audit_entity(path: str) -> tuple[AuditEntity, str | None]:
    """Best-effort entity type and id from a REST path."""
    segments = [seg for seg in path.lower().split("/") if seg]
    for i in range(len(segments) - 1, -1, -1):
        entity = _SEGMENT_ENTITIES.get(segments[i])
        if entity is None:
            continue
        nxt = segments[i + 1] if i + 1 < len(segments) else None
        entity_id = nxt if nxt and nxt.isdigit() else None
        return entity, entity_id
    return AuditEntity.SYSTEM, None


class AuditMiddleware(BaseHTTPMiddleware):
    """
    Middleware to automatically log sensitive operations (POST, PUT, PATCH, DELETE).
    """

    async def dispatch(self, request: Request, call_next):
        action = _AUDITED_METHODS.get(request.method)
        if action is None or request.url.path.startswith(_AUDIT_SKIP_PREFIXES):
            return await call_next(request)

        # Extract user info from token (manually, as dependencies haven't run)
        user_id = None
        user_email = None
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            payload = verify_token(auth_header[7:])
            if payload:
                user_id = payload.get("user_id")
                user_email = payload.get("sub")

        response = await call_next(request)

        # Log successful mutations (2xx status)
        if 200 <= response.status_code < 300:
            entity, entity_id = resolve_audit_entity(request.url.path)
            async with AsyncSessionLocal() as db:
                try:
                    await audit_service.log_action(
                        db=db,
                        user_id=user_id,
                        user_email=user_email,
                        action=resolve_audit_action(action, request.url.path),
                        entity_type=entity,
                        entity_id=entity_id,
                        request=request,
                        request_id=getattr(request.state, "request_id", None),
                        endpoint=request.url.path,
                    )
                    await db.commit()
                except Exception as e:
                    logger.error(f"Failed to log audit action: {str(e)}")

        return response
