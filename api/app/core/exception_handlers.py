"""
Global Exception Handlers

Centralized exception handling for FastAPI application.
Ensures consistent error response formatting across all endpoints.
"""

from fastapi import Request, status
# UTC-aware JSONResponse: zone-less timestamps are sent as explicit UTC.
from app.core.utc import UTCJSONResponse as JSONResponse
from fastapi.exceptions import RequestValidationError, ResponseValidationError
from fastapi import HTTPException
import logging

logger = logging.getLogger(__name__)


async def http_exception_handler(request: Request, exc: HTTPException) -> JSONResponse:
    """
    Handle HTTP exceptions with proper JSON formatting.
    
    Converts FastAPI HTTPException to standardized error response.
    A 500's detail often carries the underlying exception, so it is logged, not sent.
    """
    detail = exc.detail
    if exc.status_code == 500:
        logger.error(f"HTTP 500 on {request.method} {request.url.path}: {detail}")
        detail = "An internal server error occurred"
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error": detail,
            "status_code": exc.status_code,
            "path": str(request.url.path),
        },
        headers=getattr(exc, "headers", None),
    )


async def validation_exception_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
    """
    Handle request validation errors with clear field-level details.
    
    Transforms Pydantic validation errors into user-friendly format.
    """
    errors = []
    for error in exc.errors():
        errors.append({
            "field": ".".join(str(x) for x in error["loc"][1:]),  # Skip 'body'
            "message": error["msg"],
            "type": error["type"],
        })
    
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={
            "error": "Validation failed",
            "details": errors,
            "status_code": 422,
            "path": str(request.url.path),
        },
    )


async def response_validation_exception_handler(
    request: Request, exc: ResponseValidationError
) -> JSONResponse:
    """
    Handle response validation errors (internal server issues).
    
    This typically indicates a bug in the response model.
    Logs full details internally but returns generic error to client.
    """
    logger.exception(
        f"Response validation error on {request.method} {request.url.path}: {exc}"
    )
    
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "error": "Server error: Invalid response format",
            "status_code": 500,
            "path": str(request.url.path),
        },
    )


async def general_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """
    Catch-all handler for unexpected exceptions.
    
    Logs full traceback internally for debugging.
    Returns generic error to client for security.
    """
    logger.exception(f"Unhandled exception on {request.method} {request.url.path}: {exc}")
    
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={
            "error": "An internal server error occurred",
            "status_code": 500,
            "path": str(request.url.path),
        },
        headers=_cors_headers(request),
    )


def _cors_headers(request: Request) -> dict:
    """
    Unhandled exceptions are answered by Starlette's outermost error middleware, which
    sits outside CORSMiddleware, so the 500 would go out without CORS headers and the
    browser would report a network error instead of the server error. Add them here,
    for allowed origins only.
    """
    from app.core.config import settings

    origin = request.headers.get("origin")
    allowed = {str(o).rstrip("/") for o in settings.BACKEND_CORS_ORIGINS}
    if not origin or origin.rstrip("/") not in allowed:
        return {}
    return {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Credentials": "true",
        "Vary": "Origin",
    }


def _domain_status(exc: Exception) -> int:
    """HTTP status for a domain (business-rule) exception."""
    from app.core import exceptions as ex

    if isinstance(exc, (ex.ResourceNotFoundError, ex.StockNotFoundError, ex.ReservationNotFoundError)):
        return status.HTTP_404_NOT_FOUND
    if isinstance(exc, ex.TenantIsolationViolation):
        return status.HTTP_403_FORBIDDEN
    if isinstance(exc, (ex.StockLockTimeoutError, ex.StockDeadlockError)):
        return status.HTTP_503_SERVICE_UNAVAILABLE  # transient: client may retry
    if isinstance(exc, (ex.InvalidStateTransition, ex.CustomizationFrozenError, ex.InsufficientStockError,
                        ex.ReservationExpiredError)):
        return status.HTTP_409_CONFLICT
    if "not found" in str(exc).lower():
        return status.HTTP_404_NOT_FOUND
    return status.HTTP_400_BAD_REQUEST


async def business_rule_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """
    Domain exceptions (BusinessRuleViolation and subclasses) are expected outcomes such
    as "order not found", "insufficient balance" or "cannot cancel a delivered order".
    Without this handler they fell through to the catch-all and every one became a 500.
    """
    code = _domain_status(exc)
    if code >= 500:
        logger.warning(f"Transient domain error on {request.method} {request.url.path}: {exc}")
    content = {"error": str(exc) or exc.__class__.__name__, "status_code": code, "path": str(request.url.path)}
    details = getattr(exc, "details", None)
    if details:
        content["details"] = details
    return JSONResponse(status_code=code, content=content)


def register_exception_handlers(app):
    """
    Register all exception handlers with the FastAPI app.
    
    Call this from main.py after creating the FastAPI instance.
    """
    app.add_exception_handler(HTTPException, http_exception_handler)
    app.add_exception_handler(RequestValidationError, validation_exception_handler)
    app.add_exception_handler(ResponseValidationError, response_validation_exception_handler)
    from app.core.exceptions import BusinessRuleViolation
    app.add_exception_handler(BusinessRuleViolation, business_rule_exception_handler)
    app.add_exception_handler(Exception, general_exception_handler)
