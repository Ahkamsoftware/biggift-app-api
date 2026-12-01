import axiosClient from './axiosClient';

// --- Type definitions matching Swagger schemas ---
export type UserType = 'SUPER_ADMIN' | 'ADMIN' | 'VENDOR_ADMIN' | 'VENDOR_EMPLOYEE' | 'NORMAL_USER';
export type UserStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' | 'PENDING_VERIFICATION' | 'INVITE_SENT';
export type RoleScope = 'ADMIN' | 'VENDOR' | 'GLOBAL';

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

export interface AdminProfileResponse {
  id: number;
  user_id: number;
  display_name: string;
  title: string | null;
  department: string | null;
  phone: string | null;
  bio: string | null;
  location: string | null;
  managed_organization_id: number | null;
  admin_settings: Record<string, any> | null;
  created_at: string;
  updated_at: string;
}

export interface EmployeeProfileResponse {
  id: number;
  user_id: number;
  vendor_id: number;
  employee_id: string | null;
  full_name: string;
  department: string | null;
  job_title: string | null;
  manager_id: number | null;
  hire_date: string | null;
  work_location: string | null;
  wallet_settings: Record<string, any> | null;
  current_balance: string;
  total_spent: string;
  created_at: string;
  updated_at: string;
}

export interface UserResponse {
  id: number;
  email: string;
  status: UserStatus;
  user_type: UserType;
  is_superuser: boolean;
  last_login_at: string | null;
  roles: RoleResponse[];
  admin_profile?: AdminProfileResponse | null;
  employee_profile?: EmployeeProfileResponse | null;
  company_name?: string | null;
}

export interface AdminUserCreate {
  email: string;
  password?: string;
  full_name: string;
  is_superuser?: boolean;
  role_ids?: number[];
  module_names?: string[];
}

export interface UserUpdate {
  email?: string | null;
  full_name?: string | null;
  status?: UserStatus | null;
  role_ids?: number[] | null;
  password?: string | null;
}

export interface VendorEmployeeCreate {
  email: string;
  password?: string | null;
  full_name: string;
  vendor_id: number;
  employee_id?: string | null;
  department?: string | null;
  job_title?: string | null;
  phone_number?: string | null;
  manager_id?: number | null;
  manager_email?: string | null;
  send_test_mail?: boolean;
}

export interface EmployeeDetailedResponse {
  id: number;
  email: string;
  full_name: string;
  status: UserStatus;
  user_type: UserType;
  department: string | null;
  job_title: string | null;
  employee_id: string | null;
  work_location: string | null;
  current_balance: string;
  total_points_allocated: string;
  total_spent: string;
  recent_orders: Record<string, any>[];
}

export interface SetupPasswordRequest {
  token: string;
  password: string;
}

export interface SetupPasswordResponse {
  message: string;
  user_id: number;
  access_token: string;
  refresh_token: string | null;
  token_type: string;
}

export interface EmployeeInviteResponse {
  id: number;
  email: string;
  full_name: string;
  vendor_id: number;
  status: string;
  invite_sent_at: string;
  invite_expires_at: string;
}

export interface BulkUploadBatchRead {
  id: number;
  batch_id: string;
  vendor_id: number;
  uploaded_by_id: number;
  filename: string;
  total_rows: number;
  successful_count: number;
  failed_count: number;
  skipped_count: number;
  status: string;
  processing_time_ms: number | null;
  created_at: string;
  completed_at: string | null;
}

export interface CreatedEmployeeInfo {
  email: string;
  id: number;
  row_number: number;
  status: string;
}

export interface FailedEmployeeInfo {
  category: string;
  email: string;
  field: string;
  message: string;
  row_number: number;
}

export interface BulkUploadResponse {
  batch_id: string;
  created_employees: CreatedEmployeeInfo[];
  downloadable_report: string;
  failed: number;
  failed_employees: FailedEmployeeInfo[];
  processing_time_ms: number;
  skipped: number;
  successful: number;
  total_rows: number;
}

export interface PaginationMeta {
  total_count: number;
  total_pages: number;
  current_page: number;
  page_size: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
}

export const userAdminApi = {
  // --- Create sub-admin user ---
  createSubAdmin: async (data: AdminUserCreate): Promise<UserResponse> => {
    try {
      const response = await axiosClient.post('/api/v1/admin/users', data);
      return response.data.data || response.data;
    } catch (error) {
      console.error('Failed to create sub-admin:', error);
      throw error;
    }
  },

  // --- List all platform users ---
  listUsers: async (params?: {
    user_type?: UserType;
    status?: UserStatus;
    role_id?: number;
    page?: number;
    page_size?: number;
    search?: string;
    sort_by?: string;
    sort_order?: 'asc' | 'desc';
  }): Promise<PaginatedResponse<UserResponse>> => {
    try {
      const response = await axiosClient.get('/api/v1/admin/users', { params });
      return response.data;
    } catch (error) {
      console.error('Failed to list platform users:', error);
      throw error;
    }
  },

  // --- List Bulk Upload History ---
  listBulkUploadHistory: async (params?: {
    vendor_id?: number;
    page?: number;
    page_size?: number;
    search?: string;
    sort_by?: string;
    sort_order?: 'asc' | 'desc';
  }): Promise<PaginatedResponse<BulkUploadBatchRead>> => {
    try {
      const response = await axiosClient.get('/api/v1/admin/users/employees/bulk/history', { params });
      return response.data;
    } catch (error) {
      console.error('Failed to list bulk upload history:', error);
      throw error;
    }
  },

  // --- List Vendor Employees ---
  listEmployees: async (params?: {
    vendor_id?: number;
    status?: UserStatus;
    min_points_spent?: number | string;
    last_activity_before?: string;
    last_activity_after?: string;
    page?: number;
    page_size?: number;
    search?: string;
    sort_by?: string;
    sort_order?: 'asc' | 'desc';
  }): Promise<PaginatedResponse<UserResponse>> => {
    try {
      const response = await axiosClient.get('/api/v1/admin/users/employees', { params });
      return response.data;
    } catch (error) {
      console.error('Failed to list vendor employees:', error);
      throw error;
    }
  },

  // --- Create Vendor Employee ---
  createEmployee: async (data: VendorEmployeeCreate, vendorId?: number | null): Promise<UserResponse> => {
    try {
      const params: any = {};
      if (vendorId !== undefined && vendorId !== null) {
        params.vendor_id = vendorId;
      }
      const response = await axiosClient.post('/api/v1/admin/users/employees', data, { params });
      return response.data.data || response.data;
    } catch (error) {
      console.error('Failed to create vendor employee:', error);
      throw error;
    }
  },

  // --- Get Employee Import Template ---
  downloadImportTemplate: async (): Promise<Blob> => {
    try {
      const response = await axiosClient.get('/api/v1/admin/users/template', {
        responseType: 'blob'
      });
      return response.data;
    } catch (error) {
      console.error('Failed to download employee template:', error);
      throw error;
    }
  },

  // --- Export Employees ---
  exportEmployees: async (vendorId?: number | null): Promise<Blob> => {
    try {
      const params: any = {};
      if (vendorId !== undefined && vendorId !== null) {
        params.vendor_id = vendorId;
      }
      const response = await axiosClient.get('/api/v1/admin/users/export', {
        params,
        responseType: 'blob'
      });
      return response.data;
    } catch (error) {
      console.error('Failed to export employees:', error);
      throw error;
    }
  },

  // --- Get User ---
  getUser: async (userId: number): Promise<UserResponse> => {
    try {
      const response = await axiosClient.get(`/api/v1/admin/users/${userId}`);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to fetch user ${userId}:`, error);
      throw error;
    }
  },

  // --- Update User ---
  updateUser: async (userId: number, data: UserUpdate): Promise<UserResponse> => {
    try {
      const response = await axiosClient.patch(`/api/v1/admin/users/${userId}`, data);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to update user ${userId}:`, error);
      throw error;
    }
  },

  // --- Delete User ---
  deleteUser: async (userId: number): Promise<void> => {
    try {
      await axiosClient.delete(`/api/v1/admin/users/${userId}`);
    } catch (error) {
      console.error(`Failed to delete user ${userId}:`, error);
      throw error;
    }
  },

  // --- Bulk Upload Employees ---
  bulkUploadEmployees: async (
    file: File,
    vendorId?: number | null,
    sendTestMail = false
  ): Promise<BulkUploadResponse> => {
    try {
      const formData = new FormData();
      formData.append('file', file);
      const params: any = {};
      if (vendorId !== undefined && vendorId !== null) {
        params.vendor_id = vendorId;
      }
      if (sendTestMail !== undefined) {
        params.send_test_mail = sendTestMail;
      }
      const response = await axiosClient.post('/api/v1/admin/users/employees/bulk', formData, {
        params,
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      return response.data.data || response.data;
    } catch (error) {
      console.error('Failed to bulk upload employees:', error);
      throw error;
    }
  },

  // --- Get Employee Detail View ---
  getEmployeeDetail: async (employeeId: number, vendorId?: number | null): Promise<EmployeeDetailedResponse> => {
    try {
      const params: any = {};
      if (vendorId !== undefined && vendorId !== null) {
        params.vendor_id = vendorId;
      }
      const response = await axiosClient.get(`/api/v1/admin/users/employees/${employeeId}`, { params });
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to fetch employee detail for ${employeeId}:`, error);
      throw error;
    }
  },

  // --- Setup Password Via Invite ---
  setupPassword: async (data: SetupPasswordRequest): Promise<SetupPasswordResponse> => {
    try {
      const response = await axiosClient.post('/api/v1/admin/users/employees/setup-password', data);
      return response.data.data || response.data;
    } catch (error) {
      console.error('Failed to setup password via invite:', error);
      throw error;
    }
  },

  // --- Resend Employee Invite ---
  resendEmployeeInvite: async (
    employeeId: number,
    vendorId?: number | null,
    sendTestMail = false
  ): Promise<EmployeeInviteResponse> => {
    try {
      const params: any = {};
      if (vendorId !== undefined && vendorId !== null) {
        params.vendor_id = vendorId;
      }
      if (sendTestMail !== undefined) {
        params.send_test_mail = sendTestMail;
      }
      const response = await axiosClient.post(`/api/v1/admin/users/employees/${employeeId}/resend-invite`, null, {
        params
      });
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to resend invite for employee ${employeeId}:`, error);
      throw error;
    }
  },

  // --- Create Sub Admin User ---
  createSubAdminUser: async (data: any): Promise<any> => {
    try {
      const response = await axiosClient.post('/api/v1/admin/users', data);
      return response.data.data || response.data;
    } catch (error) {
      console.error('Failed to create sub-admin user:', error);
      throw error;
    }
  }
};

export default userAdminApi;
