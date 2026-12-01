from functools import wraps
from typing import Callable, Optional, Any
from fastapi import Depends, HTTPException, status, Request
from sqlalchemy import select, and_
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.db import get_session
from app.users.models import User
from app.auth.dependencies import get_current_user
from app.rbac.services import PermissionResolver
from app.audit.service import audit_service
from app.audit.enums import AuditAction
import uuid


async def get_user_permissions(
    user: User, db: AsyncSession = Depends(get_session)
) -> list[str]:
    """
    Dependency to resolve user's permissions.
    Returns list of permission codes.
    """
    return await PermissionResolver.resolve_user_permissions(db, user)


def validate_permissions_version(token_version: int, user_version: int) -> None:
    """
    Validate that token's permissions version matches user's current version.
    Raises 401 if mismatch (forces re-authentication).
    """
    if token_version != user_version:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={
                "code": "PERMISSIONS_CHANGED",
                "message": "Your permissions have been updated. Please log in again.",
            },
        )


def require_permission(permission_code: str):
    """
    Decorator to enforce permission requirements on route handlers.

    Permission Check Flow:
    1. SUPER_ADMIN: Bypass all checks (unrestricted access to anything)
    2. Other users: Verify required permission exists in their roles

    Usage:
        @router.post("/products")
        @require_permission("PRODUCT:CREATE")
        async def create_product(...):
            ...

    Args:
        permission_code: Required permission code (e.g., "PRODUCT:CREATE")

    Raises:
        HTTPException 401: If token is invalid or permissions version mismatch
        HTTPException 403: If user lacks required permission

    Note: Super admins (is_superuser=True or user_type='SUPER_ADMIN') automatically
    pass all permission checks without querying roles/permissions.
    """

    def decorator(func: Callable):
        @wraps(func)
        async def wrapper(*args, **kwargs):
            # Extract dependencies from kwargs
            request: Optional[Request] = kwargs.get("request")
            user: Optional[User] = kwargs.get("user") or kwargs.get("current_user")
            db: Optional[AsyncSession] = kwargs.get("db") or kwargs.get("session")

            if not user or not db:
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail="Permission check failed: missing user or db dependency",
                )

            # Generate request ID for audit trail
            request_id = str(uuid.uuid4())

            # Get request metadata
            ip_address = None
            if request and request.client:
                ip_address = request.client.host
            user_agent = request.headers.get("user-agent") if request else None
            endpoint = f"{request.method} {request.url.path}" if request else None

            # STEP 1: Resolve user permissions
            # Note: PermissionResolver automatically returns ["*"] for super admins
            user_permissions = await PermissionResolver.resolve_user_permissions(
                db, user
            )

            # STEP 2: Check permission
            # Note: PermissionResolver.check_permission() returns True for super admins
            has_permission = PermissionResolver.check_permission(
                user, user_permissions, permission_code
            )

            if not has_permission:
                # Log access denied
                await audit_service.log_authorization_event(
                    db=db,
                    user_id=user.id,
                    user_email=user.email,
                    action=AuditAction.AUTHORIZATION_FAILURE,
                    required_permission=permission_code,
                    user_permissions=user_permissions,
                    endpoint=endpoint,
                    ip_address=ip_address,
                    user_agent=user_agent,
                    request_id=request_id,
                )

                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Insufficient permissions",
                )

            # Log access granted
            await audit_service.log_authorization_event(
                db=db,
                user_id=user.id,
                user_email=user.email,
                action=AuditAction.AUTHORIZATION_SUCCESS,
                required_permission=permission_code,
                user_permissions=user_permissions,
                endpoint=endpoint,
                ip_address=ip_address,
                user_agent=user_agent,
                request_id=request_id,
            )

            # Execute the route handler
            return await func(*args, **kwargs)

        return wrapper

    def simple_wrapper(func: Callable):
        # This is a dummy wrapper for sync contexts if needed, but we focus on async
        return func

    return decorator


class PermissionChecker:
    """
    FastAPI dependency for checking permissions.
    Compatible with Pydantic v2 JSON Schema generation.

    Permission Check Flow:
    1. SUPER_ADMIN: Automatically granted (bypass permission checks)
    2. Other users: Verify required permission in their role assignments

    Usage:
        @router.get("/products", dependencies=[Depends(PermissionChecker("PRODUCT:READ"))])
        async def list_products(...):
            ...
    """

    def __init__(self, permission_code: str):
        self.permission_code = permission_code

    async def __call__(
        self,
        request: Request,
        db: AsyncSession = Depends(get_session),
        user: User = Depends(get_current_user),
    ) -> User:
        # Generate request ID for audit trail
        request_id = str(uuid.uuid4())

        # Get request metadata
        ip_address = request.client.host if request and request.client else None
        user_agent = request.headers.get("user-agent") if request else None
        endpoint = f"{request.method} {request.url.path}" if request else None

        # STEP 1: Resolve user permissions
        # Note: Super admins automatically get ["*"] marker
        user_permissions = await PermissionResolver.resolve_user_permissions(db, user)

        # STEP 2: Check permission
        # Note: Super admins automatically return True (unrestricted access)
        has_permission = PermissionResolver.check_permission(
            user, user_permissions, self.permission_code
        )

        if not has_permission:
            # Log access denied
            await audit_service.log_authorization_event(
                db=db,
                user_id=user.id,
                user_email=user.email,
                action=AuditAction.AUTHORIZATION_FAILURE,
                required_permission=self.permission_code,
                user_permissions=user_permissions,
                endpoint=endpoint,
                ip_address=ip_address,
                user_agent=user_agent,
                request_id=request_id,
            )

            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient permissions",
            )

        # Log access granted
        await audit_service.log_authorization_event(
            db=db,
            user_id=user.id,
            user_email=user.email,
            action=AuditAction.AUTHORIZATION_SUCCESS,
            required_permission=self.permission_code,
            user_permissions=user_permissions,
            endpoint=endpoint,
            ip_address=ip_address,
            user_agent=user_agent,
            request_id=request_id,
        )

        return user


def require_any_permission(*permission_codes: str):
    """
    Decorator to enforce that user has at least one of the specified permissions.
    """

    def decorator(func: Callable):
        @wraps(func)
        async def wrapper(*args, **kwargs):
            request: Optional[Request] = kwargs.get("request")
            user: Optional[User] = kwargs.get("user") or kwargs.get("current_user")
            db: Optional[AsyncSession] = kwargs.get("db") or kwargs.get("session")

            if not user or not db:
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail="Permission check failed: missing user or db dependency",
                )

            request_id = str(uuid.uuid4())
            ip_address = request.client.host if request and request.client else None
            user_agent = request.headers.get("user-agent") if request else None
            endpoint = f"{request.method} {request.url.path}" if request else None

            user_permissions = await PermissionResolver.resolve_user_permissions(
                db, user
            )

            has_permission = False
            for permission_code in permission_codes:
                if PermissionResolver.check_permission(
                    user, user_permissions, permission_code
                ):
                    has_permission = True
                    break

            if not has_permission:
                await audit_service.log_authorization_event(
                    db=db,
                    user_id=user.id,
                    user_email=user.email,
                    action=AuditAction.AUTHORIZATION_FAILURE,
                    required_permission=f"ANY({', '.join(permission_codes)})",
                    user_permissions=user_permissions,
                    endpoint=endpoint,
                    ip_address=ip_address,
                    user_agent=user_agent,
                    request_id=request_id,
                )

                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Insufficient permissions",
                )

            await audit_service.log_authorization_event(
                db=db,
                user_id=user.id,
                user_email=user.email,
                action=AuditAction.AUTHORIZATION_SUCCESS,
                required_permission=f"ANY({', '.join(permission_codes)})",
                user_permissions=user_permissions,
                endpoint=endpoint,
                ip_address=ip_address,
                user_agent=user_agent,
                request_id=request_id,
            )

            return await func(*args, **kwargs)

        return wrapper

    return decorator


def require_all_permissions(*permission_codes: str):
    """
    Decorator to enforce that user has all of the specified permissions.
    """

    def decorator(func: Callable):
        @wraps(func)
        async def wrapper(*args, **kwargs):
            request: Optional[Request] = kwargs.get("request")
            user: Optional[User] = kwargs.get("user") or kwargs.get("current_user")
            db: Optional[AsyncSession] = kwargs.get("db") or kwargs.get("session")

            if not user or not db:
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail="Permission check failed: missing user or db dependency",
                )

            request_id = str(uuid.uuid4())
            ip_address = request.client.host if request and request.client else None
            user_agent = request.headers.get("user-agent") if request else None
            endpoint = f"{request.method} {request.url.path}" if request else None

            user_permissions = await PermissionResolver.resolve_user_permissions(
                db, user
            )

            has_all_permissions = all(
                PermissionResolver.check_permission(user, user_permissions, perm)
                for perm in permission_codes
            )

            if not has_all_permissions:
                await audit_service.log_authorization_event(
                    db=db,
                    user_id=user.id,
                    user_email=user.email,
                    action=AuditAction.AUTHORIZATION_FAILURE,
                    required_permission=f"ALL({', '.join(permission_codes)})",
                    user_permissions=user_permissions,
                    endpoint=endpoint,
                    ip_address=ip_address,
                    user_agent=user_agent,
                    request_id=request_id,
                )

                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Insufficient permissions",
                )

            await audit_service.log_authorization_event(
                db=db,
                user_id=user.id,
                user_email=user.email,
                action=AuditAction.AUTHORIZATION_SUCCESS,
                required_permission=f"ALL({', '.join(permission_codes)})",
                user_permissions=user_permissions,
                endpoint=endpoint,
                ip_address=ip_address,
                user_agent=user_agent,
                request_id=request_id,
            )

            return await func(*args, **kwargs)

        return wrapper

    return decorator


def require_ownership(model: Any, path_param_name: str, user_id_field: str = "user_id"):
    """
    Dependency to ensure the current user owns the resource.
    Admins/Superadmins bypass this check if the resource exists.
    """

    async def ownership_checker(
        request: Request,
        db: AsyncSession = Depends(get_session),
        user: User = Depends(get_current_user),
    ) -> Any:
        resource_id = request.path_params.get(path_param_name)
        if not resource_id:
            raise HTTPException(
                status_code=500,
                detail=f"Ownership check failed: {path_param_name} not found in path",
            )

        try:
            resource_id = int(resource_id)
        except ValueError:
            pass

        # 1. Try fetching with ownership
        result = await db.execute(
            select(model).where(
                and_(
                    getattr(model, "id") == resource_id,
                    getattr(model, user_id_field) == user.id,
                )
            )
        )
        resource = result.scalar_one_or_none()

        if resource:
            return resource

        # 2. Check if admin bypass is warranted
        from app.users.enums import UserType

        if user.user_type in [UserType.SUPER_ADMIN, UserType.ADMIN]:
            res = await db.execute(
                select(model).where(getattr(model, "id") == resource_id)
            )
            resource = res.scalar_one_or_none()
            if resource:
                return resource

        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to access this resource",
        )

    return ownership_checker
