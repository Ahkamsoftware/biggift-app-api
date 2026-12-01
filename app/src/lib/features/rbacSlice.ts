import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import {
  rbacApi,
  RoleScope,
  RoleCreate,
  RoleUpdate,
  RoleResponse,
  PermissionCreate,
  PermissionUpdate,
  PermissionResponse,
  RoleWithPermissions,
  PermissionMatrixResponse,
  UserRoleAssign,
  UserRoleResponse,
  BulkUserRoleAssign,
  SubAdminModuleMappingRequest,
  PermissionCheckRequest,
  PermissionCheckResponse,
  RolePermissionGrant,
  RolePermissionBulkGrant,
  AuditLogResponse
} from '@/api/rbacApi';

export interface RbacState {
  roles: RoleResponse[];
  permissions: PermissionResponse[];
  permissionMatrix: PermissionMatrixResponse | null;
  selectedRoleWithPermissions: RoleWithPermissions | null;
  userRoles: Record<number, RoleResponse[]>; // userId -> roles
  userPermissions: Record<number, string[]>; // userId -> permissions
  myPermissions: string[];
  auditLogs: AuditLogResponse[];
  myAuditLogs: AuditLogResponse[];
  healthStatus: any;
  loading: boolean;
  error: string | null;
}

const initialState: RbacState = {
  roles: [],
  permissions: [],
  permissionMatrix: null,
  selectedRoleWithPermissions: null,
  userRoles: {},
  userPermissions: {},
  myPermissions: [],
  auditLogs: [],
  myAuditLogs: [],
  healthStatus: null,
  loading: false,
  error: null
};

// Reusable error handler to capture validation errors or server messages
const getErrorMessage = (err: any, fallback = 'An unexpected error occurred'): string => {
  if (err.response?.data?.detail) {
    if (typeof err.response.data.detail === 'string') {
      return err.response.data.detail;
    }
    if (Array.isArray(err.response.data.detail)) {
      return err.response.data.detail.map((e: any) => e.msg || JSON.stringify(e)).join(', ');
    }
  }
  return err.response?.data?.message || err.message || fallback;
};

// Async Thunks
export const createRoleThunk = createAsyncThunk(
  'rbac/createRole',
  async (data: RoleCreate, { rejectWithValue }) => {
    try {
      const response = await rbacApi.createRole(data);
      return response;
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, 'Failed to create role'));
    }
  }
);

export const fetchRolesThunk = createAsyncThunk(
  'rbac/fetchRoles',
  async (
    params: { scope?: RoleScope; is_active?: boolean; skip?: number; limit?: number } | undefined,
    { rejectWithValue }
  ) => {
    try {
      const response = await rbacApi.listRoles(params);
      return response;
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, 'Failed to fetch roles list'));
    }
  }
);

export const fetchRoleDetailsThunk = createAsyncThunk(
  'rbac/fetchRoleDetails',
  async (roleId: number, { rejectWithValue }) => {
    try {
      const response = await rbacApi.getRole(roleId);
      return response;
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, `Failed to fetch role details for ID ${roleId}`));
    }
  }
);

export const updateRoleThunk = createAsyncThunk(
  'rbac/updateRole',
  async ({ roleId, data }: { roleId: number; data: RoleUpdate }, { rejectWithValue }) => {
    try {
      const response = await rbacApi.updateRole(roleId, data);
      return response;
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, `Failed to update role ID ${roleId}`));
    }
  }
);

export const deleteRoleThunk = createAsyncThunk(
  'rbac/deleteRole',
  async (roleId: number, { rejectWithValue }) => {
    try {
      await rbacApi.deleteRole(roleId);
      return roleId;
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, `Failed to delete role ID ${roleId}`));
    }
  }
);

export const createPermissionThunk = createAsyncThunk(
  'rbac/createPermission',
  async (data: PermissionCreate, { rejectWithValue }) => {
    try {
      const response = await rbacApi.createPermission(data);
      return response;
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, 'Failed to create permission'));
    }
  }
);

export const fetchPermissionsThunk = createAsyncThunk(
  'rbac/fetchPermissions',
  async (
    params: { module?: string; is_active?: boolean; skip?: number; limit?: number } | undefined,
    { rejectWithValue }
  ) => {
    try {
      const response = await rbacApi.listPermissions(params);
      return response;
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, 'Failed to fetch permissions list'));
    }
  }
);

export const fetchPermissionMatrixThunk = createAsyncThunk(
  'rbac/fetchPermissionMatrix',
  async (_, { rejectWithValue }) => {
    try {
      const response = await rbacApi.getPermissionMatrix();
      return response;
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, 'Failed to fetch permission matrix'));
    }
  }
);

export const fetchPermissionDetailThunk = createAsyncThunk(
  'rbac/fetchPermissionDetail',
  async (permissionId: number, { rejectWithValue }) => {
    try {
      const response = await rbacApi.getPermission(permissionId);
      return response;
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, `Failed to fetch permission details for ID ${permissionId}`));
    }
  }
);

export const updatePermissionThunk = createAsyncThunk(
  'rbac/updatePermission',
  async ({ permissionId, data }: { permissionId: number; data: PermissionUpdate }, { rejectWithValue }) => {
    try {
      const response = await rbacApi.updatePermission(permissionId, data);
      return response;
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, `Failed to update permission ID ${permissionId}`));
    }
  }
);

export const assignRoleToUserThunk = createAsyncThunk(
  'rbac/assignRoleToUser',
  async ({ userId, data }: { userId: number; data: UserRoleAssign }, { rejectWithValue }) => {
    try {
      const response = await rbacApi.assignRoleToUser(userId, data);
      return { userId, response };
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, `Failed to assign role to user ${userId}`));
    }
  }
);

export const fetchUserRolesThunk = createAsyncThunk(
  'rbac/fetchUserRoles',
  async ({ userId, includeExpired }: { userId: number; includeExpired?: boolean }, { rejectWithValue }) => {
    try {
      const response = await rbacApi.getUserRoles(userId, includeExpired);
      return { userId, roles: response };
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, `Failed to fetch roles for user ${userId}`));
    }
  }
);

export const bulkAssignRolesThunk = createAsyncThunk(
  'rbac/bulkAssignRoles',
  async (data: BulkUserRoleAssign, { rejectWithValue }) => {
    try {
      await rbacApi.bulkAssignRoles(data);
      return data;
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, 'Failed to bulk assign roles'));
    }
  }
);

export const updateUserRoleThunk = createAsyncThunk(
  'rbac/updateUserRole',
  async (
    { userId, roleId, data }: { userId: number; roleId: number; data: UserRoleAssign },
    { rejectWithValue }
  ) => {
    try {
      const response = await rbacApi.updateUserRole(userId, roleId, data);
      return { userId, roleId, response };
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, `Failed to update user role ${roleId} for user ${userId}`));
    }
  }
);

export const removeRoleFromUserThunk = createAsyncThunk(
  'rbac/removeRoleFromUser',
  async ({ userId, roleId }: { userId: number; roleId: number }, { rejectWithValue }) => {
    try {
      await rbacApi.removeRoleFromUser(userId, roleId);
      return { userId, roleId };
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, `Failed to remove role ${roleId} from user ${userId}`));
    }
  }
);

export const fetchUserPermissionsThunk = createAsyncThunk(
  'rbac/fetchUserPermissions',
  async (userId: number, { rejectWithValue }) => {
    try {
      const response = await rbacApi.getUserPermissions(userId);
      return { userId, permissions: response };
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, `Failed to fetch permissions for user ${userId}`));
    }
  }
);

export const assignModulesToUserThunk = createAsyncThunk(
  'rbac/assignModulesToUser',
  async ({ userId, data }: { userId: number; data: SubAdminModuleMappingRequest }, { rejectWithValue }) => {
    try {
      const response = await rbacApi.assignModulesToUser(userId, data);
      return { userId, response };
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, `Failed to assign modules to user ${userId}`));
    }
  }
);

export const checkMyPermissionThunk = createAsyncThunk(
  'rbac/checkMyPermission',
  async (data: PermissionCheckRequest, { rejectWithValue }) => {
    try {
      const response = await rbacApi.checkMyPermission(data);
      return response;
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, 'Failed to verify permission'));
    }
  }
);

export const grantPermissionToRoleThunk = createAsyncThunk(
  'rbac/grantPermissionToRole',
  async ({ roleId, data }: { roleId: number; data: RolePermissionGrant }, { rejectWithValue }) => {
    try {
      await rbacApi.grantPermissionToRole(roleId, data);
      return { roleId, permissionId: data.permission_id };
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, `Failed to grant permission to role ${roleId}`));
    }
  }
);

export const bulkGrantPermissionsToRoleThunk = createAsyncThunk(
  'rbac/bulkGrantPermissionsToRole',
  async ({ roleId, data }: { roleId: number; data: RolePermissionBulkGrant }, { rejectWithValue }) => {
    try {
      await rbacApi.bulkGrantPermissionsToRole(roleId, data);
      return { roleId, permissionIds: data.permission_ids };
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, `Failed to bulk grant permissions to role ${roleId}`));
    }
  }
);

export const syncRolePermissionsThunk = createAsyncThunk(
  'rbac/syncRolePermissions',
  async ({ roleId, data }: { roleId: number; data: RolePermissionBulkGrant }, { rejectWithValue }) => {
    try {
      await rbacApi.syncRolePermissions(roleId, data);
      return { roleId, permissionIds: data.permission_ids };
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, `Failed to sync permissions for role ${roleId}`));
    }
  }
);

export const revokePermissionFromRoleThunk = createAsyncThunk(
  'rbac/revokePermissionFromRole',
  async ({ roleId, permissionId }: { roleId: number; permissionId: number }, { rejectWithValue }) => {
    try {
      await rbacApi.revokePermissionFromRole(roleId, permissionId);
      return { roleId, permissionId };
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, `Failed to revoke permission ${permissionId} from role ${roleId}`));
    }
  }
);

export const fetchAuditLogsThunk = createAsyncThunk(
  'rbac/fetchAuditLogs',
  async (
    params: { user_id?: number; event?: string; required_permission?: string; limit?: number; cursor?: number } | undefined,
    { rejectWithValue }
  ) => {
    try {
      const response = await rbacApi.queryAuditLogs(params);
      return response;
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, 'Failed to query audit logs'));
    }
  }
);

export const fetchMyAuditLogsThunk = createAsyncThunk(
  'rbac/fetchMyAuditLogs',
  async (
    params: { event?: string; limit?: number; cursor?: number } | undefined,
    { rejectWithValue }
  ) => {
    try {
      const response = await rbacApi.getMyAuditLogs(params);
      return response;
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, 'Failed to fetch my audit logs'));
    }
  }
);

export const fetchRbacHealthThunk = createAsyncThunk(
  'rbac/fetchRbacHealth',
  async (_, { rejectWithValue }) => {
    try {
      const response = await rbacApi.checkRbacHealth();
      return response;
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, 'Rbac health check query failed'));
    }
  }
);

// Create Slice
const rbacSlice = createSlice({
  name: 'rbac',
  initialState,
  reducers: {
    clearRbacState: (state) => {
      state.roles = [];
      state.permissions = [];
      state.permissionMatrix = null;
      state.selectedRoleWithPermissions = null;
      state.userRoles = {};
      state.userPermissions = {};
      state.myPermissions = [];
      state.auditLogs = [];
      state.myAuditLogs = [];
      state.healthStatus = null;
      state.loading = false;
      state.error = null;
    },
    clearRbacError: (state) => {
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      // Fetch Roles List
      .addCase(fetchRolesThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchRolesThunk.fulfilled, (state, action: PayloadAction<RoleResponse[]>) => {
        state.loading = false;
        state.roles = action.payload;
      })
      .addCase(fetchRolesThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Fetch Role Details
      .addCase(fetchRoleDetailsThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchRoleDetailsThunk.fulfilled, (state, action: PayloadAction<RoleWithPermissions>) => {
        state.loading = false;
        state.selectedRoleWithPermissions = action.payload;
      })
      .addCase(fetchRoleDetailsThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Create Role
      .addCase(createRoleThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createRoleThunk.fulfilled, (state, action: PayloadAction<RoleResponse>) => {
        state.loading = false;
        state.roles.push(action.payload);
      })
      .addCase(createRoleThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Update Role
      .addCase(updateRoleThunk.fulfilled, (state, action: PayloadAction<RoleResponse>) => {
        const idx = state.roles.findIndex(r => r.id === action.payload.id);
        if (idx !== -1) {
          state.roles[idx] = action.payload;
        }
        if (state.selectedRoleWithPermissions?.id === action.payload.id) {
          state.selectedRoleWithPermissions = {
            ...state.selectedRoleWithPermissions,
            ...action.payload
          };
        }
      })

      // Delete Role
      .addCase(deleteRoleThunk.fulfilled, (state, action: PayloadAction<number>) => {
        state.roles = state.roles.filter(r => r.id !== action.payload);
        if (state.selectedRoleWithPermissions?.id === action.payload) {
          state.selectedRoleWithPermissions = null;
        }
      })

      // Fetch Permissions List
      .addCase(fetchPermissionsThunk.fulfilled, (state, action: PayloadAction<PermissionResponse[]>) => {
        state.permissions = action.payload;
      })

      // Fetch Permission Matrix
      .addCase(fetchPermissionMatrixThunk.fulfilled, (state, action: PayloadAction<PermissionMatrixResponse>) => {
        state.permissionMatrix = action.payload;
      })

      // Fetch User Roles
      .addCase(fetchUserRolesThunk.fulfilled, (state, action: PayloadAction<{ userId: number; roles: RoleResponse[] }>) => {
        state.userRoles[action.payload.userId] = action.payload.roles;
      })

      // Fetch User Permissions
      .addCase(fetchUserPermissionsThunk.fulfilled, (state, action: PayloadAction<{ userId: number; permissions: string[] }>) => {
        state.userPermissions[action.payload.userId] = action.payload.permissions;
      })

      // Check My Permission
      .addCase(checkMyPermissionThunk.fulfilled, (state, action: PayloadAction<PermissionCheckResponse>) => {
        if (action.payload.user_permissions) {
          state.myPermissions = action.payload.user_permissions;
        }
      })

      // Grant/Sync permissions updates on selectedRole
      .addCase(syncRolePermissionsThunk.fulfilled, (state, action: PayloadAction<{ roleId: number; permissionIds: number[] }>) => {
        if (state.selectedRoleWithPermissions?.id === action.payload.roleId) {
          state.selectedRoleWithPermissions.permissions = state.permissions.filter(
            p => action.payload.permissionIds.includes(p.id)
          );
        }
      })

      // Fetch Audit Logs
      .addCase(fetchAuditLogsThunk.fulfilled, (state, action: PayloadAction<AuditLogResponse[]>) => {
        state.auditLogs = action.payload;
      })

      // Fetch My Audit Logs
      .addCase(fetchMyAuditLogsThunk.fulfilled, (state, action: PayloadAction<AuditLogResponse[]>) => {
        state.myAuditLogs = action.payload;
      })

      // Health Status
      .addCase(fetchRbacHealthThunk.fulfilled, (state, action: PayloadAction<any>) => {
        state.healthStatus = action.payload;
      });
  }
});

export const { clearRbacState, clearRbacError } = rbacSlice.actions;
export default rbacSlice.reducer;
