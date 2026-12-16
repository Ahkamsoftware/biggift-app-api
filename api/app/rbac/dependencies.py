import inspect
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


_GUARD_PARAM = "_rbac_guard"


async def _authorize(
    request: Optional[Request],
    db: AsyncSession,
    user: User,
    permission_codes: tuple[str, ...],
    mode: str,
) -> None:
    """
    Shared permission check for the decorators below. mode is "one", "any" or
    "all". SUPER_ADMIN passes (PermissionResolver returns ["*"]). Every decision
    is written to the audit log; a refusal raises 403.
    """
    request_id = str(uuid.uuid4())
    ip_address = request.client.host if request and request.client else None
    user_agent = request.headers.get("user-agent") if request else None
    endpoint = f"{request.method} {request.url.path}" if request else None

    user_permissions = await PermissionResolver.resolve_user_permissions(db, user)
    checks = [
        PermissionResolver.check_permission(user, user_permissions, code)
        for code in permission_codes
    ]
    allowed = all(checks) if mode == "all" else any(checks)
    if mode == "one":
        label = permission_codes[0]
    else:
        label = f"{mode.upper()}({', '.join(permission_codes)})"

    await audit_service.log_authorization_event(
        db=db,
        user_id=user.id,
        user_email=user.email,
        action=AuditAction.AUTHORIZATION_SUCCESS if allowed else AuditAction.AUTHORIZATION_FAILURE,
        required_permission=label,
        user_permissions=user_permissions,
        endpoint=endpoint,
        ip_address=ip_address,
        user_agent=user_agent,
        request_id=request_id,
    )
    if not allowed:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Insufficient permissions",
        )


class _RbacGuard:
    """Dependency form of the decorators: resolved before the request body is validated."""

    def __init__(self, permission_codes: tuple[str, ...], mode: str):
        self.permission_codes = permission_codes
        self.mode = mode

    async def __call__(
        self,
        request: Request,
        db: AsyncSession = Depends(get_session),
        user: User = Depends(get_current_user),
    ) -> None:
        await _authorize(request, db, user, self.permission_codes, self.mode)


def _permission_decorator(permission_codes: tuple[str, ...], mode: str):
    """
    Build a route decorator that enforces permissions.

    The decorator adds a hidden keyword-only parameter to the handler's
    signature whose default is Depends(_RbacGuard(...)). FastAPI resolves
    dependencies before it validates the body, so a caller without the
    permission gets 403 instead of a 422 that lists the expected fields.
    (Checking inside the handler, as this used to do, only ran after
    validation.) When the handler is called directly rather than through
    FastAPI, the check runs inside the wrapper from its user/db arguments.
    """

    def decorator(func: Callable):
        sig = inspect.signature(func)

        @wraps(func)
        async def wrapper(*args, **kwargs):
            if _GUARD_PARAM in kwargs:
                kwargs.pop(_GUARD_PARAM)  # FastAPI already ran the guard
            else:
                user: Optional[User] = kwargs.get("user") or kwargs.get("current_user")
                db: Optional[AsyncSession] = kwargs.get("db") or kwargs.get("session")
                if not user or not db:
                    raise HTTPException(
                        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                        detail="Permission check failed: missing user or db dependency",
                    )
                await _authorize(kwargs.get("request"), db, user, permission_codes, mode)
            return await func(*args, **kwargs)

        params = list(sig.parameters.values())
        guard = inspect.Parameter(
            _GUARD_PARAM,
            inspect.Parameter.KEYWORD_ONLY,
            default=Depends(_RbacGuard(permission_codes, mode)),
        )
        if params and params[-1].kind == inspect.Parameter.VAR_KEYWORD:
            params.insert(len(params) - 1, guard)
        else:
            params.append(guard)
        wrapper.__signature__ = sig.replace(parameters=params)
        return wrapper

    return decorator


def require_permission(permission_code: str):
    """
    Decorator to enforce a permission on a route handler.

        @router.post("/products")
        @require_permission("PRODUCT:CREATE")
        async def create_product(...):
            ...

    SUPER_ADMIN passes every check. Raises 401 without a valid token and 403
    without the permission, both before the request body is validated.
    """
    return _permission_decorator((permission_code,), "one")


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


class PlatformPermissionChecker(PermissionChecker):
    """
    PermissionChecker for platform-wide screens (all clients, product requests).

    Requires a platform account (SUPER_ADMIN or ADMIN) as well as the permission.
    Tenant roles reuse some codes for their own company (VENDOR_ADMIN holds
    VENDOR:UPDATE to edit its own profile), so the code alone must not open
    another client's records.
    """

    async def __call__(
        self,
        request: Request,
        db: AsyncSession = Depends(get_session),
        user: User = Depends(get_current_user),
    ) -> User:
        user_type = getattr(user.user_type, "value", user.user_type)
        if not (user.is_superuser or user_type in ("SUPER_ADMIN", "ADMIN")):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient permissions",
            )
        return await super().__call__(request=request, db=db, user=user)


def require_any_permission(*permission_codes: str):
    """Decorator: the user needs at least one of the permissions."""
    return _permission_decorator(tuple(permission_codes), "any")


def require_all_permissions(*permission_codes: str):
    """Decorator: the user needs every one of the permissions."""
    return _permission_decorator(tuple(permission_codes), "all")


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
