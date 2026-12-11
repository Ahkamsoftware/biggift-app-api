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
    """
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error": exc.detail,
            "status_code": exc.status_code,
            "path": str(request.url.path),
        },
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
    )


def register_exception_handlers(app):
    """
    Register all exception handlers with the FastAPI app.
    
    Call this from main.py after creating the FastAPI instance.
    """
    app.add_exception_handler(HTTPException, http_exception_handler)
    app.add_exception_handler(RequestValidationError, validation_exception_handler)
    app.add_exception_handler(ResponseValidationError, response_validation_exception_handler)
    app.add_exception_handler(Exception, general_exception_handler)
