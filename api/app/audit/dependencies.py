import functools
from typing import Optional, Any
from fastapi import Request, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.db import get_session
from app.auth.dependencies import get_current_user
from app.users.models import User
from app.audit.enums import AuditAction, AuditEntity
from app.audit.service import audit_service


def audit_log(action: AuditAction, entity: AuditEntity):
    """
    Decorator for route handlers to log admin actions.
    Note: Accessing response body or changed data is hard in decorator without middleware.
    This decorator assumes successful execution logs the arguments.
    """

    def decorator(func):
        @functools.wraps(func)
        async def wrapper(*args, **kwargs):
            # Extract dependencies (Request, DB, User) from kwargs
            # This is tricky because FastAPI injects them by name or position.
            # We rely on naming convention or we inspect signature?
            # Easier approach: Use dependency injection within the route,
            # OR make this a logical wrapper that runs AFTER the function.

            # This simplified version just runs the function and tries to find params.
            result = await func(*args, **kwargs)

            # Try to grab relevant data
            # This implementation is brittle.
            # Better approach: Call audit_service.log_action EXPLICITLY in the route handler.
            # OR use a middleware that checks route tags.

            return result

        return wrapper

    return decorator


# Explicit calling is preferred for better control over "changes" diff.
# So we won't strictly use this decorator for logic, but maybe for simple tagging.
pass
