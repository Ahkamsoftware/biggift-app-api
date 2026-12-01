from datetime import datetime, timezone
from pydantic import BaseModel, Field, ConfigDict, field_validator
from app.rbac.enums import RoleScope, PermissionStatus


# ============================================================================
# Role Schemas
# ============================================================================


class RoleBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    code: str = Field(..., min_length=1, max_length=100)
    scope: RoleScope
    description: str | None = None


class RoleCreate(RoleBase):
    pass


class RoleUpdate(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=100)
    description: str | None = None
    is_active: bool | None = None


class RoleResponse(RoleBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    is_active: bool
    created_at: datetime
    updated_at: datetime
    created_by_id: int | None


class RoleWithPermissions(RoleResponse):
    permissions: list["PermissionResponse"] = []


class RoleWithUsers(RoleResponse):
    user_count: int


# ============================================================================
# Permission Schemas
# ============================================================================


class PermissionBase(BaseModel):
    code: str = Field(..., min_length=1, max_length=100)
    module: str = Field(..., min_length=1, max_length=50)
    action: str = Field(..., min_length=1, max_length=50)
    description: str | None = None


class PermissionCreate(PermissionBase):
    pass


class PermissionUpdate(BaseModel):
    description: str | None = None
    is_active: bool | None = None


class PermissionResponse(PermissionBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    is_active: bool
    version: int
    created_at: datetime


class PermissionWithRoles(PermissionResponse):
    roles: list[RoleResponse] = []


# ============================================================================
# UserRole Schemas
# ============================================================================


class UserRoleAssign(BaseModel):
    role_id: int
    expires_at: datetime | None = None

    @field_validator("expires_at")
    @classmethod
    def convert_to_naive_datetime(cls, v: datetime | None) -> datetime | None:
        """Convert timezone-aware datetime to naive UTC datetime"""
        if v is not None and v.tzinfo is not None:
            # Convert to UTC and remove timezone info
            return v.astimezone(timezone.utc).replace(tzinfo=None)
        return v


class BulkUserRoleAssign(BaseModel):
    """Schema for bulk assigning roles to multiple users"""

    user_ids: list[int] = Field(
        ..., min_length=1, description="List of user IDs to assign roles to"
    )
    role_ids: list[int] = Field(
        ..., min_length=1, description="List of role IDs to assign"
    )
    expires_at: datetime | None = Field(
        None, description="Optional expiration date for all assignments"
    )

    @field_validator("expires_at")
    @classmethod
    def convert_to_naive_datetime(cls, v: datetime | None) -> datetime | None:
        """Convert timezone-aware datetime to naive UTC datetime"""
        if v is not None and v.tzinfo is not None:
            # Convert to UTC and remove timezone info
            return v.astimezone(timezone.utc).replace(tzinfo=None)
        return v


class UserRoleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    role_id: int
    assigned_at: datetime
    assigned_by_id: int | None
    expires_at: datetime | None
    is_active: bool


class UserRoleWithDetails(UserRoleResponse):
    role: RoleResponse


class UserWithRoles(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    user_type: str
    roles: list[RoleResponse] = []
    permissions: list[str] = []  # List of permission codes


# ============================================================================
# RolePermission Schemas
# ============================================================================


class RolePermissionGrant(BaseModel):
    permission_id: int


class RolePermissionBulkGrant(BaseModel):
    permission_ids: list[int] = Field(..., min_length=1)


class RolePermissionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    role_id: int
    permission_id: int
    granted_at: datetime
    granted_by_id: int | None


class RolePermissionWithDetails(RolePermissionResponse):
    permission: PermissionResponse


# ============================================================================
# Permission Check Schemas
# ============================================================================


class PermissionCheckRequest(BaseModel):
    permission_code: str


class PermissionCheckResponse(BaseModel):
    has_permission: bool
    user_permissions: list[str] = []


# ============================================================================
# Module Mapping Schemas
# ============================================================================


class ModulePermissions(BaseModel):
    module: str
    permissions: list[PermissionResponse]


class PermissionMatrixResponse(BaseModel):
    modules: list[ModulePermissions]


class SubAdminModuleMappingRequest(BaseModel):
    module_names: list[str] = Field(..., min_length=1)
