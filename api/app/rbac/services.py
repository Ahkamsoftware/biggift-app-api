from datetime import datetime
from sqlalchemy import select, and_, or_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from fastapi import HTTPException, status
from app.rbac.models import Role, Permission, RolePermission, UserRole
from app.audit.models import AuditLog
from app.rbac.schemas import (
    RoleCreate,
    RoleUpdate,
    PermissionCreate,
    PermissionUpdate,
    UserRoleAssign,
    RolePermissionGrant,
)
from app.rbac.enums import RoleScope
from app.users.models import User
from app.users.enums import UserType


# ============================================================================
# Role Service
# ============================================================================


class RoleService:
    """Service for managing roles"""

    @staticmethod
    async def create_role(
        db: AsyncSession, role_data: RoleCreate, created_by_id: int | None = None
    ) -> Role:
        """Create a new role"""
        # Check if code already exists
        result = await db.execute(select(Role).where(Role.code == role_data.code))
        existing = result.scalar_one_or_none()

        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Role with code '{role_data.code}' already exists",
            )

        role = Role(
            name=role_data.name,
            code=role_data.code,
            scope=role_data.scope,
            description=role_data.description,
            created_by_id=created_by_id,
        )

        db.add(role)
        await db.commit()
        await db.refresh(role)
        return role

    @staticmethod
    async def get_role(db: AsyncSession, role_id: int) -> Role:
        """Get role by ID"""
        result = await db.execute(select(Role).where(Role.id == role_id))
        role = result.scalar_one_or_none()

        if not role:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Role with id {role_id} not found",
            )

        return role

    @staticmethod
    async def get_role_by_code(db: AsyncSession, code: str) -> Role | None:
        """Get role by code"""
        result = await db.execute(select(Role).where(Role.code == code))
        return result.scalar_one_or_none()

    @staticmethod
    async def list_roles(
        db: AsyncSession,
        scope: RoleScope | None = None,
        is_active: bool | None = None,
        skip: int = 0,
        limit: int = 100,
    ) -> list[Role]:
        """List roles with optional filters"""
        query = select(Role)

        if scope:
            query = query.where(Role.scope == scope)
        if is_active is not None:
            query = query.where(Role.is_active == is_active)

        query = query.offset(skip).limit(limit)

        result = await db.execute(query)
        return list(result.scalars().all())

    @staticmethod
    async def update_role(
        db: AsyncSession, role_id: int, role_data: RoleUpdate
    ) -> Role:
        """Update role"""
        role = await RoleService.get_role(db, role_id)

        if role_data.name is not None:
            role.name = role_data.name
        if role_data.description is not None:
            role.description = role_data.description
        if role_data.is_active is not None:
            role.is_active = role_data.is_active

        await db.commit()
        await db.refresh(role)
        return role

    @staticmethod
    async def delete_role(db: AsyncSession, role_id: int) -> None:
        """Delete role (soft delete by setting is_active=False)"""
        role = await RoleService.get_role(db, role_id)
        role.is_active = False
        await db.commit()

    @staticmethod
    async def get_role_permissions(db: AsyncSession, role_id: int) -> list[Permission]:
        """Get all permissions for a role"""
        result = await db.execute(
            select(Role)
            .options(selectinload(Role.permissions))
            .where(Role.id == role_id)
        )
        role = result.scalar_one_or_none()

        if not role:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Role with id {role_id} not found",
            )

        return role.permissions

    @staticmethod
    async def get_role_user_count(db: AsyncSession, role_id: int) -> int:
        """Get count of users with this role"""
        result = await db.execute(
            select(UserRole).where(
                and_(UserRole.role_id == role_id, UserRole.is_active == True)
            )
        )
        count = len(list(result.scalars().all()))
        return count


# ============================================================================
# Permission Service
# ============================================================================


class PermissionService:
    """Service for managing permissions"""

    @staticmethod
    async def create_permission(
        db: AsyncSession, permission_data: PermissionCreate
    ) -> Permission:
        """Create a new permission"""
        # Check if code already exists
        result = await db.execute(
            select(Permission).where(Permission.code == permission_data.code)
        )
        existing = result.scalar_one_or_none()

        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Permission with code '{permission_data.code}' already exists",
            )

        permission = Permission(
            code=permission_data.code,
            module=permission_data.module,
            action=permission_data.action,
            description=permission_data.description,
        )

        db.add(permission)
        await db.commit()
        await db.refresh(permission)
        return permission

    @staticmethod
    async def get_permission(db: AsyncSession, permission_id: int) -> Permission:
        """Get permission by ID"""
        result = await db.execute(
            select(Permission).where(Permission.id == permission_id)
        )
        permission = result.scalar_one_or_none()

        if not permission:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Permission with id {permission_id} not found",
            )

        return permission

    @staticmethod
    async def get_permission_by_code(db: AsyncSession, code: str) -> Permission | None:
        """Get permission by code"""
        result = await db.execute(select(Permission).where(Permission.code == code))
        return result.scalar_one_or_none()

    @staticmethod
    async def list_permissions(
        db: AsyncSession,
        module: str | None = None,
        is_active: bool | None = None,
        skip: int = 0,
        limit: int = 100,
    ) -> list[Permission]:
        """List permissions with optional filters"""
        query = select(Permission)

        if module:
            query = query.where(Permission.module == module)
        if is_active is not None:
            query = query.where(Permission.is_active == is_active)

        query = query.offset(skip).limit(limit)

        result = await db.execute(query)
        return list(result.scalars().all())

    @staticmethod
    async def update_permission(
        db: AsyncSession, permission_id: int, permission_data: PermissionUpdate
    ) -> Permission:
        """Update permission"""
        permission = await PermissionService.get_permission(db, permission_id)

        if permission_data.description is not None:
            permission.description = permission_data.description
        if permission_data.is_active is not None:
            permission.is_active = permission_data.is_active

        await db.commit()
        await db.refresh(permission)
        return permission

    @staticmethod
    async def get_permission_roles(db: AsyncSession, permission_id: int) -> list[Role]:
        """Get all roles that have this permission"""
        result = await db.execute(
            select(Permission)
            .options(selectinload(Permission.roles))
            .where(Permission.id == permission_id)
        )
        permission = result.scalar_one_or_none()

        if not permission:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Permission with id {permission_id} not found",
            )

        return permission.roles

    @staticmethod
    async def get_permission_matrix(db: AsyncSession) -> list[dict]:
        """Get all permissions grouped by module"""
        result = await db.execute(
            select(Permission).where(Permission.is_active == True)
        )
        permissions = result.scalars().all()

        matrix = {}
        for p in permissions:
            if p.module not in matrix:
                matrix[p.module] = []
            matrix[p.module].append(p)

        return [
            {"module": module, "permissions": perms} for module, perms in matrix.items()
        ]


# ============================================================================
# UserRole Service
# ============================================================================


class UserRoleService:
    """Service for managing user-role assignments"""

    @staticmethod
    def validate_role_scope(user: User, role: Role) -> None:
        """
        Validate that role scope matches user type.
        Prevents privilege escalation attacks.
        """
        if role.scope == RoleScope.ADMIN and user.user_type != UserType.ADMIN:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cannot assign ADMIN-scoped role to {user.user_type} user",
            )

        if role.scope == RoleScope.VENDOR and user.user_type not in [
            UserType.VENDOR_ADMIN,
            UserType.VENDOR_EMPLOYEE,
        ]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cannot assign VENDOR-scoped role to {user.user_type} user",
            )

    @staticmethod
    async def increment_permissions_version(db: AsyncSession, user_id: int) -> None:
        """
        Increment user's permissions version.
        Forces re-authentication on next API call.
        """
        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()

        if user:
            user.permissions_version += 1
            await db.commit()

    @staticmethod
    async def assign_role(
        db: AsyncSession,
        user_id: int,
        role_data: UserRoleAssign,
        assigned_by_id: int | None = None,
    ) -> UserRole:
        """Assign role to user"""
        # Get user and role
        result = await db.execute(select(User).where(User.id == user_id))
        user = result.scalar_one_or_none()

        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"User with id {user_id} not found",
            )

        role = await RoleService.get_role(db, role_data.role_id)

        # Validate role scope
        UserRoleService.validate_role_scope(user, role)

        # Check if assignment already exists
        result = await db.execute(
            select(UserRole).where(
                and_(UserRole.user_id == user_id, UserRole.role_id == role_data.role_id)
            )
        )
        existing = result.scalar_one_or_none()

        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"User already has role '{role.name}'",
            )

        # Create assignment
        user_role = UserRole(
            user_id=user_id,
            role_id=role_data.role_id,
            assigned_by_id=assigned_by_id,
            expires_at=role_data.expires_at,
        )

        db.add(user_role)

        # Increment permissions version
        await UserRoleService.increment_permissions_version(db, user_id)

        await db.commit()
        await db.refresh(user_role)
        return user_role

    @staticmethod
    async def update_user_role(
        db: AsyncSession,
        user_id: int,
        role_id: int,
        role_data: UserRoleAssign,
        updated_by_id: int | None = None,
    ) -> UserRole:
        """Update an existing user-role assignment"""
        # Get existing assignment
        result = await db.execute(
            select(UserRole).where(
                and_(UserRole.user_id == user_id, UserRole.role_id == role_id)
            )
        )
        user_role = result.scalar_one_or_none()

        if not user_role:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User role assignment not found",
            )

        # Update fields
        user_role.expires_at = role_data.expires_at
        user_role.assigned_by_id = updated_by_id

        # Increment permissions version
        await UserRoleService.increment_permissions_version(db, user_id)

        await db.commit()
        await db.refresh(user_role)
        return user_role

    @staticmethod
    async def bulk_assign_roles(
        db: AsyncSession,
        user_ids: list[int],
        role_ids: list[int],
        assigned_by_id: int | None = None,
        expires_at: datetime | None = None,
    ) -> dict:
        """
        Bulk assign roles to multiple users.

        Returns a summary of successful and failed assignments.
        """
        from app.rbac.schemas import UserRoleAssign

        # Validate that all users exist
        result = await db.execute(select(User).where(User.id.in_(user_ids)))
        users = {user.id: user for user in result.scalars().all()}

        missing_user_ids = set(user_ids) - set(users.keys())
        if missing_user_ids:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Users not found: {list(missing_user_ids)}",
            )

        # Validate that all roles exist
        result = await db.execute(select(Role).where(Role.id.in_(role_ids)))
        roles = {role.id: role for role in result.scalars().all()}

        missing_role_ids = set(role_ids) - set(roles.keys())
        if missing_role_ids:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Roles not found: {list(missing_role_ids)}",
            )

        # Track results
        successful_assignments = []
        failed_assignments = []

        # Perform assignments
        for user_id in user_ids:
            user = users[user_id]

            for role_id in role_ids:
                role = roles[role_id]

                try:
                    # Validate role scope
                    UserRoleService.validate_role_scope(user, role)

                    # Check if assignment already exists
                    result = await db.execute(
                        select(UserRole).where(
                            and_(
                                UserRole.user_id == user_id, UserRole.role_id == role_id
                            )
                        )
                    )
                    existing = result.scalar_one_or_none()

                    if existing:
                        failed_assignments.append(
                            {
                                "user_id": user_id,
                                "role_id": role_id,
                                "reason": f"User already has role '{role.name}'",
                            }
                        )
                        continue

                    # Create assignment
                    user_role = UserRole(
                        user_id=user_id,
                        role_id=role_id,
                        assigned_by_id=assigned_by_id,
                        expires_at=expires_at,
                    )

                    db.add(user_role)
                    successful_assignments.append(
                        {
                            "user_id": user_id,
                            "role_id": role_id,
                            "role_name": role.name,
                        }
                    )

                except HTTPException as e:
                    failed_assignments.append(
                        {
                            "user_id": user_id,
                            "role_id": role_id,
                            "reason": e.detail,
                        }
                    )

        # Increment permissions version for all affected users
        for user_id in user_ids:
            await UserRoleService.increment_permissions_version(db, user_id)

        await db.commit()

        return {
            "total_attempted": len(user_ids) * len(role_ids),
            "successful": len(successful_assignments),
            "failed": len(failed_assignments),
            "successful_assignments": successful_assignments,
            "failed_assignments": failed_assignments,
        }

    @staticmethod
    async def remove_role(db: AsyncSession, user_id: int, role_id: int) -> None:
        """Remove role from user"""
        result = await db.execute(
            select(UserRole).where(
                and_(UserRole.user_id == user_id, UserRole.role_id == role_id)
            )
        )
        user_role = result.scalar_one_or_none()

        if not user_role:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User role assignment not found",
            )

        await db.delete(user_role)

        # Increment permissions version
        await UserRoleService.increment_permissions_version(db, user_id)

        await db.commit()

    @staticmethod
    async def get_user_roles(
        db: AsyncSession, user_id: int, include_expired: bool = False
    ) -> list[Role]:
        """Get all roles for a user"""
        query = (
            select(Role)
            .join(UserRole)
            .where(and_(UserRole.user_id == user_id, UserRole.is_active == True))
        )

        if not include_expired:
            query = query.where(
                or_(
                    UserRole.expires_at.is_(None),
                    UserRole.expires_at > datetime.utcnow(),
                )
            )

        result = await db.execute(query)
        return list(result.scalars().all())

    @staticmethod
    async def get_user_permissions(db: AsyncSession, user_id: int) -> list[str]:
        """
        Get all permission codes for a user.
        Resolves permissions from all active, non-expired roles.
        """
        # Get user's active roles
        roles = await UserRoleService.get_user_roles(db, user_id, include_expired=False)

        if not roles:
            return []

        # Get all permissions from these roles
        role_ids = [role.id for role in roles]

        result = await db.execute(
            select(Permission)
            .join(RolePermission)
            .where(
                and_(RolePermission.role_id.in_(role_ids), Permission.is_active == True)
            )
            .distinct()
        )
        permissions = result.scalars().all()

        return [p.code for p in permissions]

    @staticmethod
    async def assign_modules_to_user(
        db: AsyncSession,
        user_id: int,
        module_names: list[str],
        assigned_by_id: int | None = None,
    ) -> Role:
        """
        Assign a set of modules to a user via a generated role.
        This role will contain all permissions for the specified modules.
        """
        # Create a deterministic code for this module combination
        modules_sorted = sorted(list(set(module_names)))
        role_code = f"MODULE_ACCESS_{'_'.join(modules_sorted)}".upper()[:100]
        role_name = f"Module Access: {', '.join(modules_sorted)}"

        # 1. Ensure the role exists
        result = await db.execute(select(Role).where(Role.code == role_code))
        role = result.scalar_one_or_none()

        if not role:
            # Create the role
            role = Role(
                name=role_name,
                code=role_code,
                scope=RoleScope.GLOBAL,
                description=f"Auto-generated role for access to modules: {', '.join(modules_sorted)}",
                created_by_id=assigned_by_id,
            )
            db.add(role)
            await db.flush()

            # 2. Grant all permissions for these modules to this role
            perm_result = await db.execute(
                select(Permission).where(
                    and_(
                        Permission.module.in_(module_names),
                        Permission.is_active == True,
                    )
                )
            )
            permissions = perm_result.scalars().all()

            for perm in permissions:
                db.add(
                    RolePermission(
                        role_id=role.id,
                        permission_id=perm.id,
                        granted_by_id=assigned_by_id,
                    )
                )

        # 3. Revoke existing module access roles from this user
        existing_user_roles_result = await db.execute(
            select(UserRole)
            .join(Role)
            .where(and_(UserRole.user_id == user_id, Role.code.like("MODULE_ACCESS_%")))
        )
        existing_user_roles = existing_user_roles_result.scalars().all()
        for ur in existing_user_roles:
            await db.delete(ur)

        # 4. Assign this role to the user
        from app.rbac.schemas import UserRoleAssign

        await UserRoleService.assign_role(
            db,
            user_id,
            UserRoleAssign(role_id=role.id),
            assigned_by_id=assigned_by_id,
        )

        await db.commit()
        return role


# ============================================================================
# RolePermission Service
# ============================================================================


class RolePermissionService:
    """Service for managing role-permission grants"""

    @staticmethod
    async def grant_permission(
        db: AsyncSession,
        role_id: int,
        permission_data: RolePermissionGrant,
        granted_by_id: int | None = None,
    ) -> RolePermission:
        """Grant permission to role"""
        # Verify role and permission exist
        role = await RoleService.get_role(db, role_id)
        permission = await PermissionService.get_permission(
            db, permission_data.permission_id
        )

        # Check if grant already exists
        result = await db.execute(
            select(RolePermission).where(
                and_(
                    RolePermission.role_id == role_id,
                    RolePermission.permission_id == permission_data.permission_id,
                )
            )
        )
        existing = result.scalar_one_or_none()

        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Role already has permission '{permission.code}'",
            )

        # Create grant
        role_permission = RolePermission(
            role_id=role_id,
            permission_id=permission_data.permission_id,
            granted_by_id=granted_by_id,
        )

        db.add(role_permission)

        # Increment permissions version for all users with this role
        result = await db.execute(
            select(UserRole.user_id).where(
                and_(UserRole.role_id == role_id, UserRole.is_active == True)
            )
        )
        user_ids = result.scalars().all()

        for user_id in user_ids:
            await UserRoleService.increment_permissions_version(db, user_id)

        await db.commit()
        await db.refresh(role_permission)
        return role_permission

    @staticmethod
    async def bulk_grant_permissions(
        db: AsyncSession,
        role_id: int,
        permission_ids: list[int],
        granted_by_id: int | None = None,
    ) -> list[RolePermission]:
        """Grant multiple permissions to role"""
        role = await RoleService.get_role(db, role_id)

        role_permissions = []
        for permission_id in permission_ids:
            try:
                rp = await RolePermissionService.grant_permission(
                    db,
                    role_id,
                    RolePermissionGrant(permission_id=permission_id),
                    granted_by_id,
                )
                role_permissions.append(rp)
            except HTTPException:
                # Skip if already exists
                continue

        return role_permissions

    @staticmethod
    async def sync_permissions(
        db: AsyncSession,
        role_id: int,
        permission_ids: list[int],
        granted_by_id: int | None = None,
    ) -> list[RolePermission]:
        """Sync permissions to role (replaces existing ones)"""
        # 1. Get current permissions
        result = await db.execute(
            select(RolePermission).where(RolePermission.role_id == role_id)
        )
        current_grants = result.scalars().all()
        current_permission_ids = {g.permission_id for g in current_grants}

        target_permission_ids = set(permission_ids)

        # 2. Identify removals
        to_remove = [
            g for g in current_grants if g.permission_id not in target_permission_ids
        ]
        for grant in to_remove:
            await db.delete(grant)

        # 3. Identify additions
        to_add = target_permission_ids - current_permission_ids
        for perm_id in to_add:
            new_grant = RolePermission(
                role_id=role_id,
                permission_id=perm_id,
                granted_by_id=granted_by_id,
            )
            db.add(new_grant)

        # 4. Increment permissions version for all users with this role
        from app.rbac.models import UserRole

        result = await db.execute(
            select(UserRole.user_id).where(
                and_(UserRole.role_id == role_id, UserRole.is_active == True)
            )
        )
        user_ids = result.scalars().all()

        for user_id in user_ids:
            await UserRoleService.increment_permissions_version(db, user_id)

        await db.commit()

        # Refresh and return final list
        result = await db.execute(
            select(RolePermission).where(RolePermission.role_id == role_id)
        )
        return list(result.scalars().all())

    @staticmethod
    async def revoke_permission(
        db: AsyncSession, role_id: int, permission_id: int
    ) -> None:
        """Revoke permission from role"""
        result = await db.execute(
            select(RolePermission).where(
                and_(
                    RolePermission.role_id == role_id,
                    RolePermission.permission_id == permission_id,
                )
            )
        )
        role_permission = result.scalar_one_or_none()

        if not role_permission:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Role permission grant not found",
            )

        await db.delete(role_permission)

        # Increment permissions version for all users with this role
        result = await db.execute(
            select(UserRole.user_id).where(
                and_(UserRole.role_id == role_id, UserRole.is_active == True)
            )
        )
        user_ids = result.scalars().all()

        for user_id in user_ids:
            await UserRoleService.increment_permissions_version(db, user_id)

        await db.commit()


# ============================================================================
# Permission Resolver
# ============================================================================


class PermissionResolver:
    """Service for runtime permission resolution and checking"""

    @staticmethod
    async def resolve_user_permissions(db: AsyncSession, user: User) -> list[str]:
        """
        Resolve all permissions for a user.
        Returns list of permission codes.
        
        Super Admin Bypass:
        - If user.is_superuser=True OR user_type='SUPER_ADMIN', returns ["*"]
        - Super admin has unrestricted access to ALL operations
        - No role/permission check needed for super admins
        """
        from app.users.enums import UserType
        
        # PRIORITY 1: Super admin bypass - unrestricted access
        # Check both is_superuser flag AND user_type enum for safety
        if user.is_superuser or user.user_type == UserType.SUPER_ADMIN:
            return ["*"]  # Special marker for super admin (all permissions)

        # PRIORITY 2: Vendor admin default permissions bypass
        # Ensure Vendor Admins have all vendor-scoped permissions by default,
        # even if their database role mappings were not fully initialized.
        db_permissions = await UserRoleService.get_user_permissions(db, user.id)
        if user.user_type == UserType.VENDOR_ADMIN:
            vendor_admin_defaults = {
                "VENDOR:UPDATE",
                "USER:INVITE",
                "USER:REMOVE_ROLE",
                "USER:ASSIGN_ROLE",
                "USER:READ",
                "PRODUCT:READ",
                "ORDER:READ",
                "ANALYTICS:READ",
                "EMPLOYEE_MANAGE",
                "EMPLOYEE_VIEW",
                "THEME:CREATE",
                "THEME:READ",
                "THEME:UPDATE",
                "THEME:DELETE",
                "THEME:PUBLISH",
                "THEME:UPLOAD_MEDIA",
            }
            return list(set(db_permissions).union(vendor_admin_defaults))

        # PRIORITY 3: Regular users - resolve from roles
        return db_permissions

    @staticmethod
    def check_permission(
        user: User, user_permissions: list[str], required_permission: str
    ) -> bool:
        """
        Check if user has required permission.
        Returns True if allowed, False otherwise.
        
        Permission Check Flow:
        1. SUPER_ADMIN: Always returns True (bypass all checks)
        2. Other users: Check if required_permission exists in user_permissions list
        
        Note: This method is called AFTER resolve_user_permissions, so super admins
        will have ["*"] in their permissions list, but we check is_superuser again
        for explicit clarity and performance.
        """
        from app.users.enums import UserType
        
        # PRIORITY 1: Super admin bypass - unrestricted access
        # Check both is_superuser flag AND user_type enum for safety
        if user.is_superuser or user.user_type == UserType.SUPER_ADMIN:
            return True

        # PRIORITY 2: Regular users - check specific permission
        return required_permission in user_permissions


# Audit Service is now handled by app.audit.service.audit_service
