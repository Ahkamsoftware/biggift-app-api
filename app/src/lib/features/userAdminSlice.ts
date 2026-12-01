import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import {
  userAdminApi,
  UserType,
  UserStatus,
  UserResponse,
  AdminUserCreate,
  UserUpdate,
  VendorEmployeeCreate,
  EmployeeDetailedResponse,
  SetupPasswordRequest,
  SetupPasswordResponse,
  EmployeeInviteResponse,
  BulkUploadBatchRead,
  BulkUploadResponse,
  PaginatedResponse,
  PaginationMeta
} from '@/api/userAdminApi';

export interface UserAdminState {
  users: UserResponse[];
  usersMeta: PaginationMeta | null;
  employees: UserResponse[];
  employeesMeta: PaginationMeta | null;
  bulkHistory: BulkUploadBatchRead[];
  bulkHistoryMeta: PaginationMeta | null;
  selectedUser: UserResponse | null;
  selectedEmployee: EmployeeDetailedResponse | null;
  bulkUploadResult: BulkUploadResponse | null;
  loading: boolean;
  error: string | null;
}

const initialState: UserAdminState = {
  users: [],
  usersMeta: null,
  employees: [],
  employeesMeta: null,
  bulkHistory: [],
  bulkHistoryMeta: null,
  selectedUser: null,
  selectedEmployee: null,
  bulkUploadResult: null,
  loading: false,
  error: null
};

// Async Thunks
export const createSubAdminUser = createAsyncThunk(
  'userAdmin/createSubAdminUser',
  async (data: AdminUserCreate, { rejectWithValue }) => {
    try {
      const response = await userAdminApi.createSubAdmin(data);
      return response;
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || err.message || 'Failed to create sub-admin';
      return rejectWithValue(errorMsg);
    }
  }
);

export const fetchUsersList = createAsyncThunk(
  'userAdmin/fetchUsersList',
  async (
    params: {
      user_type?: UserType;
      status?: UserStatus;
      role_id?: number;
      page?: number;
      page_size?: number;
      search?: string;
      sort_by?: string;
      sort_order?: 'asc' | 'desc';
    } | undefined,
    { rejectWithValue }
  ) => {
    try {
      const response = await userAdminApi.listUsers(params);
      return response;
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || err.message || 'Failed to fetch users';
      return rejectWithValue(errorMsg);
    }
  }
);

export const fetchBulkUploadHistory = createAsyncThunk(
  'userAdmin/fetchBulkUploadHistory',
  async (
    params: {
      vendor_id?: number;
      page?: number;
      page_size?: number;
      search?: string;
      sort_by?: string;
      sort_order?: 'asc' | 'desc';
    } | undefined,
    { rejectWithValue }
  ) => {
    try {
      const response = await userAdminApi.listBulkUploadHistory(params);
      return response;
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || err.message || 'Failed to fetch bulk upload history';
      return rejectWithValue(errorMsg);
    }
  }
);

export const fetchEmployeesList = createAsyncThunk(
  'userAdmin/fetchEmployeesList',
  async (
    params: {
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
    } | undefined,
    { rejectWithValue }
  ) => {
    try {
      const response = await userAdminApi.listEmployees(params);
      return response;
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || err.message || 'Failed to fetch employees list';
      return rejectWithValue(errorMsg);
    }
  }
);

export const createVendorEmployee = createAsyncThunk(
  'userAdmin/createVendorEmployee',
  async (
    { data, vendorId }: { data: VendorEmployeeCreate; vendorId?: number | null },
    { rejectWithValue }
  ) => {
    try {
      const response = await userAdminApi.createEmployee(data, vendorId);
      return response;
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || err.message || 'Failed to create employee';
      return rejectWithValue(errorMsg);
    }
  }
);

export const fetchUserDetail = createAsyncThunk(
  'userAdmin/fetchUserDetail',
  async (userId: number, { rejectWithValue }) => {
    try {
      const response = await userAdminApi.getUser(userId);
      return response;
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || err.message || 'Failed to fetch user details';
      return rejectWithValue(errorMsg);
    }
  }
);

export const updatePlatformUser = createAsyncThunk(
  'userAdmin/updatePlatformUser',
  async ({ userId, data }: { userId: number; data: UserUpdate }, { rejectWithValue }) => {
    try {
      const response = await userAdminApi.updateUser(userId, data);
      return response;
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || err.message || 'Failed to update user';
      return rejectWithValue(errorMsg);
    }
  }
);

export const deletePlatformUser = createAsyncThunk(
  'userAdmin/deletePlatformUser',
  async (userId: number, { rejectWithValue }) => {
    try {
      await userAdminApi.deleteUser(userId);
      return userId;
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || err.message || 'Failed to delete user';
      return rejectWithValue(errorMsg);
    }
  }
);

export const bulkUploadEmployeesList = createAsyncThunk(
  'userAdmin/bulkUploadEmployeesList',
  async (
    { file, vendorId, sendTestMail }: { file: File; vendorId?: number | null; sendTestMail?: boolean },
    { rejectWithValue }
  ) => {
    try {
      const response = await userAdminApi.bulkUploadEmployees(file, vendorId, sendTestMail);
      return response;
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || err.message || 'Failed to upload bulk employees file';
      return rejectWithValue(errorMsg);
    }
  }
);

export const fetchEmployeeDetailed = createAsyncThunk(
  'userAdmin/fetchEmployeeDetailed',
  async (
    { employeeId, vendorId }: { employeeId: number; vendorId?: number | null },
    { rejectWithValue }
  ) => {
    try {
      const response = await userAdminApi.getEmployeeDetail(employeeId, vendorId);
      return response;
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || err.message || 'Failed to fetch detailed employee view';
      return rejectWithValue(errorMsg);
    }
  }
);

export const resendInvite = createAsyncThunk(
  'userAdmin/resendInvite',
  async (
    { employeeId, vendorId, sendTestMail }: { employeeId: number; vendorId?: number | null; sendTestMail?: boolean },
    { rejectWithValue }
  ) => {
    try {
      const response = await userAdminApi.resendEmployeeInvite(employeeId, vendorId, sendTestMail);
      return response;
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || err.message || 'Failed to resend employee invite';
      return rejectWithValue(errorMsg);
    }
  }
);

// Create Slice
const userAdminSlice = createSlice({
  name: 'userAdmin',
  initialState,
  reducers: {
    clearUserAdminState: (state) => {
      state.users = [];
      state.usersMeta = null;
      state.employees = [];
      state.employeesMeta = null;
      state.bulkHistory = [];
      state.bulkHistoryMeta = null;
      state.selectedUser = null;
      state.selectedEmployee = null;
      state.bulkUploadResult = null;
      state.loading = false;
      state.error = null;
    },
    clearUserAdminError: (state) => {
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      // Fetch Users List
      .addCase(fetchUsersList.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchUsersList.fulfilled, (state, action: PayloadAction<PaginatedResponse<UserResponse>>) => {
        state.loading = false;
        state.users = action.payload.data;
        state.usersMeta = action.payload.meta;
      })
      .addCase(fetchUsersList.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Create Sub-Admin User
      .addCase(createSubAdminUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createSubAdminUser.fulfilled, (state, action: PayloadAction<UserResponse>) => {
        state.loading = false;
        state.users.unshift(action.payload);
      })
      .addCase(createSubAdminUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Fetch Bulk Upload History
      .addCase(fetchBulkUploadHistory.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchBulkUploadHistory.fulfilled, (state, action: PayloadAction<PaginatedResponse<BulkUploadBatchRead>>) => {
        state.loading = false;
        state.bulkHistory = action.payload.data;
        state.bulkHistoryMeta = action.payload.meta;
      })
      .addCase(fetchBulkUploadHistory.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Fetch Employees List
      .addCase(fetchEmployeesList.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchEmployeesList.fulfilled, (state, action: PayloadAction<PaginatedResponse<UserResponse>>) => {
        state.loading = false;
        state.employees = action.payload.data;
        state.employeesMeta = action.payload.meta;
      })
      .addCase(fetchEmployeesList.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Create Employee
      .addCase(createVendorEmployee.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createVendorEmployee.fulfilled, (state, action: PayloadAction<UserResponse>) => {
        state.loading = false;
        state.employees.unshift(action.payload);
      })
      .addCase(createVendorEmployee.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Fetch User Detail
      .addCase(fetchUserDetail.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchUserDetail.fulfilled, (state, action: PayloadAction<UserResponse>) => {
        state.loading = false;
        state.selectedUser = action.payload;
      })
      .addCase(fetchUserDetail.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Update User
      .addCase(updatePlatformUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updatePlatformUser.fulfilled, (state, action: PayloadAction<UserResponse>) => {
        state.loading = false;
        state.selectedUser = action.payload;
        // Update user in users list
        const idx = state.users.findIndex(u => u.id === action.payload.id);
        if (idx !== -1) {
          state.users[idx] = action.payload;
        }
        // Update user in employees list
        const empIdx = state.employees.findIndex(e => e.id === action.payload.id);
        if (empIdx !== -1) {
          state.employees[empIdx] = action.payload;
        }
      })
      .addCase(updatePlatformUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Delete User
      .addCase(deletePlatformUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deletePlatformUser.fulfilled, (state, action: PayloadAction<number>) => {
        state.loading = false;
        state.users = state.users.filter(u => u.id !== action.payload);
        state.employees = state.employees.filter(e => e.id !== action.payload);
        if (state.selectedUser?.id === action.payload) {
          state.selectedUser = null;
        }
      })
      .addCase(deletePlatformUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Bulk Upload Employees
      .addCase(bulkUploadEmployeesList.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.bulkUploadResult = null;
      })
      .addCase(bulkUploadEmployeesList.fulfilled, (state, action: PayloadAction<BulkUploadResponse>) => {
        state.loading = false;
        state.bulkUploadResult = action.payload;
      })
      .addCase(bulkUploadEmployeesList.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Fetch Detailed Employee
      .addCase(fetchEmployeeDetailed.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchEmployeeDetailed.fulfilled, (state, action: PayloadAction<EmployeeDetailedResponse>) => {
        state.loading = false;
        state.selectedEmployee = action.payload;
      })
      .addCase(fetchEmployeeDetailed.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  }
});

export const { clearUserAdminState, clearUserAdminError } = userAdminSlice.actions;
export default userAdminSlice.reducer;
