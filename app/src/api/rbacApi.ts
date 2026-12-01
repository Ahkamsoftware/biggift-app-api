import axiosClient from './axiosClient';

// --- Type definitions matching Swagger schemas ---
export type RoleScope = 'ADMIN' | 'VENDOR' | 'GLOBAL';

export interface RoleCreate {
  name: string;
  code: string;
  scope: RoleScope;
  description?: string | null;
}

export interface RoleUpdate {
  name?: string | null;
  description?: string | null;
  is_active?: boolean | null;
}

export interface RoleResponse {
  id: number;
  name: string;
  code: string;
  scope: RoleScope;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  created_by_id: number | null;
}

export interface PermissionCreate {
  code: string;
  module: string;
  action: string;
  description?: string | null;
}

export interface PermissionUpdate {
  description?: string | null;
  is_active?: boolean | null;
}

export interface PermissionResponse {
  id: number;
  code: string;
  module: string;
  action: string;
  description: string | null;
  is_active: boolean;
  version: number;
  created_at: string;
}

export interface RoleWithPermissions extends RoleResponse {
  permissions: PermissionResponse[];
}

export interface ModulePermissions {
  module: string;
  permissions: PermissionResponse[];
}

export interface PermissionMatrixResponse {
  modules: ModulePermissions[];
}

export interface UserRoleAssign {
  role_id: number;
  expires_at?: string | null;
}

export interface UserRoleResponse {
  id: number;
  user_id: number;
  role_id: number;
  assigned_at: string;
  assigned_by_id: number | null;
  expires_at: string | null;
  is_active: boolean;
}

export interface BulkUserRoleAssign {
  user_ids: number[];
  role_ids: number[];
  expires_at?: string | null;
}

export interface SubAdminModuleMappingRequest {
  module_names: string[];
}

export interface PermissionCheckRequest {
  permission_code: string;
}

export interface PermissionCheckResponse {
  has_permission: boolean;
  user_permissions?: string[];
}

export interface RolePermissionGrant {
  permission_id: number;
}

export interface RolePermissionBulkGrant {
  permission_ids: number[];
}

export interface AuditLogResponse {
  id: number;
  action: string;
  user_id: number | null;
  user_email: string | null;
  required_permission: string | null;
  user_permissions: any[] | null;
  resource_type: string | null;
  resource_id: string | null;
  endpoint: string | null;
  ip_address: string | null;
  user_agent: string | null;
  vendor_id: number | null;
  request_id: string | null;
  created_at: string;
}

export const rbacApi = {
  // --- Create Role ---
  createRole: async (data: RoleCreate): Promise<RoleResponse> => {
    try {
      const response = await axiosClient.post('/api/v1/admin/rbac/roles', data);
      return response.data.data || response.data;
    } catch (error) {
      console.error('Failed to create role:', error);
      throw error;
    }
  },

  // --- List Roles ---
  listRoles: async (params?: {
    scope?: RoleScope;
    is_active?: boolean;
    skip?: number;
    limit?: number;
  }): Promise<RoleResponse[]> => {
    try {
      const response = await axiosClient.get('/api/v1/admin/rbac/roles', { params });
      return response.data.data || response.data || [];
    } catch (error) {
      console.error('Failed to list roles:', error);
      throw error;
    }
  },

  // --- Get Role ---
  getRole: async (roleId: number): Promise<RoleWithPermissions> => {
    try {
      const response = await axiosClient.get(`/api/v1/admin/rbac/roles/${roleId}`);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to get role ${roleId}:`, error);
      throw error;
    }
  },

  // --- Update Role ---
  updateRole: async (roleId: number, data: RoleUpdate): Promise<RoleResponse> => {
    try {
      const response = await axiosClient.put(`/api/v1/admin/rbac/roles/${roleId}`, data);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to update role ${roleId}:`, error);
      throw error;
    }
  },

  // --- Delete Role ---
  deleteRole: async (roleId: number): Promise<void> => {
    try {
      await axiosClient.delete(`/api/v1/admin/rbac/roles/${roleId}`);
    } catch (error) {
      console.error(`Failed to delete role ${roleId}:`, error);
      throw error;
    }
  },

  // --- Create Permission ---
  createPermission: async (data: PermissionCreate): Promise<PermissionResponse> => {
    try {
      const response = await axiosClient.post('/api/v1/admin/rbac/permissions', data);
      return response.data.data || response.data;
    } catch (error) {
      console.error('Failed to create permission:', error);
      throw error;
    }
  },

  // --- List Permissions ---
  listPermissions: async (params?: {
    module?: string;
    is_active?: boolean;
    skip?: number;
    limit?: number;
  }): Promise<PermissionResponse[]> => {
    try {
      const response = await axiosClient.get('/api/v1/admin/rbac/permissions', { params });
      return response.data.data || response.data || [];
    } catch (error) {
      console.error('Failed to list permissions:', error);
      throw error;
    }
  },

  // --- Get Permission Matrix ---
  getPermissionMatrix: async (): Promise<PermissionMatrixResponse> => {
    try {
      const response = await axiosClient.get('/api/v1/admin/rbac/permissions/matrix');
      return response.data.data || response.data;
    } catch (error) {
      console.error('Failed to get permission matrix:', error);
      throw error;
    }
  },

  // --- Get Permission ---
  getPermission: async (permissionId: number): Promise<PermissionResponse> => {
    try {
      const response = await axiosClient.get(`/api/v1/admin/rbac/permissions/${permissionId}`);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to get permission ${permissionId}:`, error);
      throw error;
    }
  },

  // --- Update Permission ---
  updatePermission: async (permissionId: number, data: PermissionUpdate): Promise<PermissionResponse> => {
    try {
      const response = await axiosClient.put(`/api/v1/admin/rbac/permissions/${permissionId}`, data);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to update permission ${permissionId}:`, error);
      throw error;
    }
  },

  // --- Assign Role To User ---
  assignRoleToUser: async (userId: number, data: UserRoleAssign): Promise<UserRoleResponse> => {
    try {
      const response = await axiosClient.post(`/api/v1/admin/rbac/users/${userId}/roles`, data);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to assign role to user ${userId}:`, error);
      throw error;
    }
  },

  // --- Get User Roles ---
  getUserRoles: async (userId: number, includeExpired = false): Promise<RoleResponse[]> => {
    try {
      const response = await axiosClient.get(`/api/v1/admin/rbac/users/${userId}/roles`, {
        params: { include_expired: includeExpired }
      });
      return response.data.data || response.data || [];
    } catch (error) {
      console.error(`Failed to get roles for user ${userId}:`, error);
      throw error;
    }
  },

  // --- Bulk Assign Roles To Users ---
  bulkAssignRoles: async (data: BulkUserRoleAssign): Promise<void> => {
    try {
      await axiosClient.post('/api/v1/admin/rbac/users/bulk/assign-roles', data);
    } catch (error) {
      console.error('Failed to bulk assign roles:', error);
      throw error;
    }
  },

  // --- Update User Role ---
  updateUserRole: async (userId: number, roleId: number, data: UserRoleAssign): Promise<UserRoleResponse> => {
    try {
      const response = await axiosClient.put(`/api/v1/admin/rbac/users/${userId}/roles/${roleId}`, data);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to update user role ${roleId} for user ${userId}:`, error);
      throw error;
    }
  },

  // --- Remove Role From User ---
  removeRoleFromUser: async (userId: number, roleId: number): Promise<void> => {
    try {
      await axiosClient.delete(`/api/v1/admin/rbac/users/${userId}/roles/${roleId}`);
    } catch (error) {
      console.error(`Failed to remove role ${roleId} from user ${userId}:`, error);
      throw error;
    }
  },

  // --- Get User Permissions ---
  getUserPermissions: async (userId: number): Promise<string[]> => {
    try {
      const response = await axiosClient.get(`/api/v1/admin/rbac/users/${userId}/permissions`);
      return response.data.data || response.data || [];
    } catch (error) {
      console.error(`Failed to get permissions for user ${userId}:`, error);
      throw error;
    }
  },

  // --- Assign Modules To User ---
  assignModulesToUser: async (userId: number, data: SubAdminModuleMappingRequest): Promise<RoleResponse> => {
    try {
      const response = await axiosClient.post(`/api/v1/admin/rbac/users/${userId}/modules`, data);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to assign modules to user ${userId}:`, error);
      throw error;
    }
  },

  // --- Check My Permission ---
  checkMyPermission: async (data: PermissionCheckRequest): Promise<PermissionCheckResponse> => {
    try {
      const response = await axiosClient.post('/api/v1/admin/rbac/users/me/check-permission', data);
      return response.data.data || response.data;
    } catch (error) {
      console.error('Failed to check permission:', error);
      throw error;
    }
  },

  // --- Grant Permission To Role ---
  grantPermissionToRole: async (roleId: number, data: RolePermissionGrant): Promise<void> => {
    try {
      await axiosClient.post(`/api/v1/admin/rbac/roles/${roleId}/permissions`, data);
    } catch (error) {
      console.error(`Failed to grant permission to role ${roleId}:`, error);
      throw error;
    }
  },

  // --- Bulk Grant Permissions To Role ---
  bulkGrantPermissionsToRole: async (roleId: number, data: RolePermissionBulkGrant): Promise<void> => {
    try {
      await axiosClient.post(`/api/v1/admin/rbac/roles/${roleId}/permissions/bulk`, data);
    } catch (error) {
      console.error(`Failed to bulk grant permissions to role ${roleId}:`, error);
      throw error;
    }
  },

  // --- Sync Role Permissions ---
  syncRolePermissions: async (roleId: number, data: RolePermissionBulkGrant): Promise<void> => {
    try {
      await axiosClient.post(`/api/v1/admin/rbac/roles/${roleId}/permissions/sync`, data);
    } catch (error) {
      console.error(`Failed to sync permissions for role ${roleId}:`, error);
      throw error;
    }
  },

  // --- Revoke Permission From Role ---
  revokePermissionFromRole: async (roleId: number, permissionId: number): Promise<void> => {
    try {
      await axiosClient.delete(`/api/v1/admin/rbac/roles/${roleId}/permissions/${permissionId}`);
    } catch (error) {
      console.error(`Failed to revoke permission ${permissionId} from role ${roleId}:`, error);
      throw error;
    }
  },

  // --- Query Audit Logs ---
  queryAuditLogs: async (params?: {
    user_id?: number;
    event?: string;
    required_permission?: string;
    limit?: number;
    cursor?: number;
  }): Promise<AuditLogResponse[]> => {
    try {
      const response = await axiosClient.get('/api/v1/admin/rbac/audit/logs', { params });
      return response.data.data || response.data || [];
    } catch (error) {
      console.error('Failed to query audit logs:', error);
      throw error;
    }
  },

  // --- Get My Audit Logs ---
  getMyAuditLogs: async (params?: {
    event?: string;
    limit?: number;
    cursor?: number;
  }): Promise<AuditLogResponse[]> => {
    try {
      const response = await axiosClient.get('/api/v1/admin/rbac/audit/my-logs', { params });
      return response.data.data || response.data || [];
    } catch (error) {
      console.error('Failed to get my audit logs:', error);
      throw error;
    }
  },

  // --- Rbac Health Check ---
  checkRbacHealth: async (): Promise<any> => {
    try {
      const response = await axiosClient.get('/api/v1/admin/rbac/health');
      return response.data;
    } catch (error) {
      console.error('Rbac health check failed:', error);
      throw error;
    }
  }
};

export default rbacApi;
