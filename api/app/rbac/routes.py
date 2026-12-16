from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.db import get_session
from app.auth.dependencies import get_current_active_user, get_current_superuser
from app.users.models import User
from app.rbac.services import (
    RoleService,
    PermissionService,
    UserRoleService,
    RolePermissionService,
    PermissionResolver,
)
from app.audit.service import AuditService
from app.audit.schemas import AuditLogResponse, AuditLogQuery
from app.rbac.schemas import (
    RoleCreate,
    RoleUpdate,
    RoleResponse,
    RoleWithPermissions,
    PermissionCreate,
    PermissionUpdate,
    PermissionResponse,
    UserRoleAssign,
    BulkUserRoleAssign,
    UserRoleResponse,
    UserWithRoles,
    RolePermissionGrant,
    RolePermissionBulkGrant,
    PermissionCheckRequest,
    PermissionCheckResponse,
    PermissionMatrixResponse,
    SubAdminModuleMappingRequest,
)
from app.rbac.enums import RoleScope

router = APIRouter(prefix="/rbac", tags=["ADMIN - RBAC"])


# ============================================================================
# Role Management Endpoints
# ============================================================================



async def get_platform_admin(
    current_user: User = Depends(get_current_active_user),
) -> User:
    """Role/permission catalog reads are for BigGift platform admins only.
    Before this, any signed-in customer, employee or client admin could list
    every role, permission and the full permission matrix."""
    user_type = getattr(current_user.user_type, "value", current_user.user_type)
    if current_user.is_superuser or user_type in ("SUPER_ADMIN", "ADMIN"):
        return current_user
    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions")

@router.post("/roles", response_model=RoleResponse, status_code=status.HTTP_201_CREATED)
async def create_role(
    role_data: RoleCreate,
    current_user: User = Depends(get_current_superuser),
    db: AsyncSession = Depends(get_session),
):
    """Create a new role (Superuser only)."""
    role = await RoleService.create_role(db, role_data, created_by_id=current_user.id)
    return role


@router.get("/roles", response_model=list[RoleResponse])
async def list_roles(
    scope: RoleScope | None = None,
    is_active: bool | None = None,
    skip: int = 0,
    limit: int = 100,
    current_user: User = Depends(get_platform_admin),
    db: AsyncSession = Depends(get_session),
):
    """List all roles with optional filters (Authenticated users)."""
    roles = await RoleService.list_roles(
        db, scope=scope, is_active=is_active, skip=skip, limit=limit
    )
    return roles


@router.get("/roles/{role_id}", response_model=RoleWithPermissions)
async def get_role(
    role_id: int,
    current_user: User = Depends(get_platform_admin),
    db: AsyncSession = Depends(get_session),
):
    """Get role details including permissions (Authenticated users)."""
    role = await RoleService.get_role(db, role_id)
    permissions = await RoleService.get_role_permissions(db, role_id)

    return RoleWithPermissions.model_validate(role)


@router.put("/roles/{role_id}", response_model=RoleResponse)
async def update_role(
    role_id: int,
    role_data: RoleUpdate,
    current_user: User = Depends(get_current_superuser),
    db: AsyncSession = Depends(get_session),
):
    """Update role details (Superuser only)."""
    role = await RoleService.update_role(db, role_id, role_data)
    return role


@router.delete("/roles/{role_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_role(
    role_id: int,
    current_user: User = Depends(get_current_superuser),
    db: AsyncSession = Depends(get_session),
):
    """Delete role via soft delete (Superuser only)."""
    await RoleService.delete_role(db, role_id)
    return None


# ============================================================================
# Permission Management Endpoints
# ============================================================================


@router.post(
    "/permissions",
    response_model=PermissionResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_permission(
    permission_data: PermissionCreate,
    current_user: User = Depends(get_current_superuser),
    db: AsyncSession = Depends(get_session),
):
    """
    Create a new permission.

    Requires: Superuser privileges
    """
    permission = await PermissionService.create_permission(db, permission_data)
    return permission


@router.get("/permissions", response_model=list[PermissionResponse])
async def list_permissions(
    module: str | None = None,
    is_active: bool | None = None,
    skip: int = 0,
    limit: int = 100,
    current_user: User = Depends(get_platform_admin),
    db: AsyncSession = Depends(get_session),
):
    """
    List all permissions with optional filters.

    Requires: Authenticated user
    """
    permissions = await PermissionService.list_permissions(
        db, module=module, is_active=is_active, skip=skip, limit=limit
    )
    return permissions


@router.get("/permissions/matrix", response_model=PermissionMatrixResponse)
async def get_permission_matrix(
    current_user: User = Depends(get_platform_admin),
    db: AsyncSession = Depends(get_session),
):
    """
    Get all permissions grouped by module.
    Useful for Role Builders and module selection.

    Requires: Authenticated user
    """
    matrix = await PermissionService.get_permission_matrix(db)
    return {"modules": matrix}


@router.get("/permissions/{permission_id}", response_model=PermissionResponse)
async def get_permission(
    permission_id: int,
    current_user: User = Depends(get_platform_admin),
    db: AsyncSession = Depends(get_session),
):
    """
    Get permission details.

    Requires: Authenticated user
    """
    permission = await PermissionService.get_permission(db, permission_id)
    return permission


@router.put("/permissions/{permission_id}", response_model=PermissionResponse)
async def update_permission(
    permission_id: int,
    permission_data: PermissionUpdate,
    current_user: User = Depends(get_current_superuser),
    db: AsyncSession = Depends(get_session),
):
    """
    Update permission details.

    Requires: Superuser privileges
    """
    permission = await PermissionService.update_permission(
        db, permission_id, permission_data
    )
    return permission


# ============================================================================
# User-Role Assignment Endpoints
# ============================================================================


@router.post(
    "/users/{user_id}/roles",
    response_model=UserRoleResponse,
    status_code=status.HTTP_201_CREATED,
)
async def assign_role_to_user(
    user_id: int,
    role_data: UserRoleAssign,
    current_user: User = Depends(get_current_superuser),
    db: AsyncSession = Depends(get_session),
):
    """Assign a role to a user and force re-authentication."""
    user_role = await UserRoleService.assign_role(
        db, user_id, role_data, assigned_by_id=current_user.id
    )
    return user_role


@router.post(
    "/users/bulk/assign-roles",
    status_code=status.HTTP_201_CREATED,
)
async def bulk_assign_roles_to_users(
    bulk_data: BulkUserRoleAssign,
    current_user: User = Depends(get_current_superuser),
    db: AsyncSession = Depends(get_session),
):
    """Bulk assign roles to multiple users and force re-authentication."""
    result = await UserRoleService.bulk_assign_roles(
        db,
        user_ids=bulk_data.user_ids,
        role_ids=bulk_data.role_ids,
        assigned_by_id=current_user.id,
        expires_at=bulk_data.expires_at,
    )
    return result


@router.put(
    "/users/{user_id}/roles/{role_id}",
    response_model=UserRoleResponse,
)
async def update_user_role(
    user_id: int,
    role_id: int,
    role_data: UserRoleAssign,
    current_user: User = Depends(get_current_superuser),
    db: AsyncSession = Depends(get_session),
):
    """Update a user's role assignment and force re-authentication."""
    user_role = await UserRoleService.update_user_role(
        db, user_id, role_id, role_data, updated_by_id=current_user.id
    )
    return user_role


@router.delete(
    "/users/{user_id}/roles/{role_id}", status_code=status.HTTP_204_NO_CONTENT
)
async def remove_role_from_user(
    user_id: int,
    role_id: int,
    current_user: User = Depends(get_current_superuser),
    db: AsyncSession = Depends(get_session),
):
    """
    Remove a role from a user.

    Increments user's permissions_version (forces re-authentication).

    Requires: Superuser privileges
    """
    await UserRoleService.remove_role(db, user_id, role_id)
    return None


@router.get("/users/{user_id}/roles", response_model=list[RoleResponse])
async def get_user_roles(
    user_id: int,
    include_expired: bool = False,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Get all roles assigned to a user.

    Requires: Authenticated user (can only view own roles unless superuser)
    """
    # Users can only view their own roles unless they're superuser
    if user_id != current_user.id and not current_user.is_superuser:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions"
        )

    roles = await UserRoleService.get_user_roles(
        db, user_id, include_expired=include_expired
    )
    return roles


@router.get("/users/{user_id}/permissions", response_model=list[str])
async def get_user_permissions(
    user_id: int,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Get all permission codes for a user.

    Resolves permissions from all active, non-expired roles.

    Requires: Authenticated user (can only view own permissions unless superuser)
    """
    # Users can only view their own permissions unless they're superuser
    if user_id != current_user.id and not current_user.is_superuser:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient permissions"
        )

    permissions = await UserRoleService.get_user_permissions(db, user_id)
    return permissions


@router.post("/users/{user_id}/modules", response_model=RoleResponse)
async def assign_modules_to_user(
    user_id: int,
    request: SubAdminModuleMappingRequest,
    current_user: User = Depends(get_current_superuser),
    db: AsyncSession = Depends(get_session),
):
    """
    Assign a user to specific modules.
    Creates/Assigns a role containing all permissions for these modules.

    Requires: Superuser privileges
    """
    role = await UserRoleService.assign_modules_to_user(
        db, user_id, request.module_names, assigned_by_id=current_user.id
    )
    return role


@router.post("/users/me/check-permission", response_model=PermissionCheckResponse)
async def check_my_permission(
    permission_check: PermissionCheckRequest,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Check if current user has a specific permission.

    Requires: Authenticated user
    """
    user_permissions = await PermissionResolver.resolve_user_permissions(
        db, current_user
    )
    has_permission = PermissionResolver.check_permission(
        current_user, user_permissions, permission_check.permission_code
    )

    return PermissionCheckResponse(
        has_permission=has_permission,
        user_permissions=user_permissions if has_permission else [],
    )


# ============================================================================
# Role-Permission Grant Endpoints
# ============================================================================


@router.post("/roles/{role_id}/permissions", status_code=status.HTTP_201_CREATED)
async def grant_permission_to_role(
    role_id: int,
    permission_data: RolePermissionGrant,
    current_user: User = Depends(get_current_superuser),
    db: AsyncSession = Depends(get_session),
):
    """
    Grant a permission to a role.

    Increments permissions_version for all users with this role.

    Requires: Superuser privileges
    """
    role_permission = await RolePermissionService.grant_permission(
        db, role_id, permission_data, granted_by_id=current_user.id
    )
    return {"message": "Permission granted successfully", "id": role_permission.id}


@router.post("/roles/{role_id}/permissions/bulk", status_code=status.HTTP_201_CREATED)
async def bulk_grant_permissions_to_role(
    role_id: int,
    bulk_data: RolePermissionBulkGrant,
    current_user: User = Depends(get_current_superuser),
    db: AsyncSession = Depends(get_session),
):
    """
    Grant multiple permissions to a role.

    Increments permissions_version for all users with this role.

    Requires: Superuser privileges
    """
    role_permissions = await RolePermissionService.bulk_grant_permissions(
        db, role_id, bulk_data.permission_ids, granted_by_id=current_user.id
    )
    return {
        "message": f"Granted {len(role_permissions)} permissions successfully",
        "granted_count": len(role_permissions),
    }


@router.post("/roles/{role_id}/permissions/sync", status_code=status.HTTP_200_OK)
async def sync_role_permissions(
    role_id: int,
    bulk_data: RolePermissionBulkGrant,
    current_user: User = Depends(get_current_superuser),
    db: AsyncSession = Depends(get_session),
):
    """
    Sync multiple permissions to a role (replaces existing ones).

    Requires: Superuser privileges
    """
    role_permissions = await RolePermissionService.sync_permissions(
        db, role_id, bulk_data.permission_ids, granted_by_id=current_user.id
    )
    return {
        "message": f"Synced {len(role_permissions)} permissions successfully",
        "granted_count": len(role_permissions),
    }


@router.delete(
    "/roles/{role_id}/permissions/{permission_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def revoke_permission_from_role(
    role_id: int,
    permission_id: int,
    current_user: User = Depends(get_current_superuser),
    db: AsyncSession = Depends(get_session),
):
    """
    Revoke a permission from a role.

    Increments permissions_version for all users with this role.

    Requires: Superuser privileges
    """
    await RolePermissionService.revoke_permission(db, role_id, permission_id)
    return None


# ============================================================================
# Audit Log Endpoints
# ============================================================================


@router.get("/audit/logs", response_model=list[AuditLogResponse])
async def query_audit_logs(
    user_id: int | None = None,
    event: str | None = None,
    required_permission: str | None = None,
    limit: int = 100,
    cursor: int | None = None,
    current_user: User = Depends(get_current_superuser),
    db: AsyncSession = Depends(get_session),
):
    """
    Query audit logs with filters. Uses cursor pagination.

    Requires: Superuser privileges
    """
    query_params = AuditLogQuery(
        user_id=user_id,
        event=event,
        required_permission=required_permission,
        limit=limit,
        cursor=cursor,
    )

    logs = await AuditService.query_audit_logs(db, query_params)
    return logs


@router.get("/audit/my-logs", response_model=list[AuditLogResponse])
async def get_my_audit_logs(
    event: str | None = None,
    limit: int = 50,
    cursor: int | None = None,
    current_user: User = Depends(get_current_active_user),
    db: AsyncSession = Depends(get_session),
):
    """
    Get audit logs for current user. Uses cursor pagination.

    Requires: Authenticated user
    """
    query_params = AuditLogQuery(
        user_id=current_user.id, event=event, limit=limit, cursor=cursor
    )

    logs = await AuditService.query_audit_logs(db, query_params)
    return logs


# ============================================================================
# Health Check
# ============================================================================


@router.get("/health")
async def rbac_health_check():
    """RBAC system health check"""
    return {"status": "healthy", "service": "RBAC", "version": "1.0.0"}
