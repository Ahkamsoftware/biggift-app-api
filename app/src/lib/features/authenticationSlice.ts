import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit'
import axios from 'axios'
import { API_BASE_URL } from '@/config/apiConfig'
import axiosClient from '@/api/axiosClient';

interface RoleAccess {
  [role: string]: string[]
}
interface RegisterPayload {
  name: string;
  email: string;
  phone: string;
  password: string;
}

interface User {
  id: number
  first_name: string
  last_name?: string | null
  email_address: string
  phone_number?: string | null
  profile_image_url?: string | null
  is_active: boolean
  role_access: RoleAccess
  // Add more fields as needed
}
interface NormalUser {
  id: number;
  full_name: string;
  email_address: string;
  phone_number?: string | null;
  profile_image_url?: string | null;
  // other fields as needed
}
interface AuthState {
  user: User | null
  normalUser: NormalUser | null
  token: string | null
  loading: boolean
  error: string | null
}

interface LoginPayload {
  email_address: string
  password: string
}

export const loginUser = createAsyncThunk(
  'auth/loginUser',
  async (payload: LoginPayload, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_BASE_URL}/api/v1/auth/admin/login`, {
        email: payload.email_address,
        password: payload.password
      }, {
        headers: { 'Content-Type': 'application/json' }
      })

      const data = response.data;
      const token = data.access_token || data.data?.access_token;

      if (token) {
        localStorage.setItem('biggift-token', token);
        localStorage.setItem('access_token', token);
        const refreshToken = data.refresh_token || data.data?.refresh_token;
        if (refreshToken) {
          localStorage.setItem('biggift-refresh-token', refreshToken);
        }

        // Fetch details of admin profile
        const profileRes = await axios.get(`${API_BASE_URL}/api/v1/customer/profile/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const user = profileRes.data.data || profileRes.data;

        return {
          user,
          token
        }
      } else {
        return rejectWithValue(data.message || data.error || 'Login failed')
      }
    } catch (error: any) {
      if (error.response?.data?.error) {
        return rejectWithValue(error.response.data.error)
      }
      if (error.response?.data?.message) {
        return rejectWithValue(error.response.data.message)
      }
      return rejectWithValue(error.message || 'Login failed')
    }
  }
)

export const registerUser = createAsyncThunk(
  'auth/registerUser',
  async (payload: RegisterPayload, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_BASE_URL}/api/v1/auth/register`, {
        email: payload.email,
        password: payload.password,
        full_name: payload.name,
        phone: payload.phone,
      }, {
        headers: { 'Content-Type': 'application/json' }
      });

      const data = response.data;
      if (response.status === 200 || response.status === 201 || data?.success || data?.access_token) {
        return data?.data || data;
      } else {
        return rejectWithValue(data?.message || data?.error || 'Registration failed');
      }
    } catch (error: any) {
      if (error.response?.data?.error) {
        return rejectWithValue(error.response.data.error);
      }
      if (error.response?.data?.message) {
        return rejectWithValue(error.response.data.message);
      }
      return rejectWithValue(error.message || 'Registration failed');
    }
  }
);


export const loginNormalUser = createAsyncThunk(
  'auth/loginNormalUser',
  async (payload: LoginPayload, { rejectWithValue }) => {
    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/v1/auth/login`,
        {
          email: payload.email_address,
          password: payload.password,
        },
        {
          headers: { 'Content-Type': 'application/json' },
        }
      );

      const data = response.data;
      const token = data.access_token || data.data?.access_token;

      if (token) {
        localStorage.setItem('biggift-token', token);
        localStorage.setItem('access_token', token);
        const refreshToken = data.refresh_token || data.data?.refresh_token;
        if (refreshToken) {
          localStorage.setItem('biggift-refresh-token', refreshToken);
        }

        // Fetch details of normal user profile
        const profileRes = await axios.get(`${API_BASE_URL}/api/v1/customer/profile/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const user = profileRes.data.data || profileRes.data;

        return {
          user,
          token,
        };
      } else {
        return rejectWithValue(data.message || data.error || 'Login failed');
      }
    } catch (error: any) {
      if (error.response?.data?.error) {
        return rejectWithValue(error.response.data.error);
      }
      if (error.response?.data?.message) {
        return rejectWithValue(error.response.data.message);
      }
      return rejectWithValue(error.message || 'Login failed');
    }
  }
);

export interface ForgotPasswordPayload {
  email: string;
}

export interface ResetPasswordPayload {
  email: string;
  otp_code: string;
  new_password: string;
}

export interface ChangePasswordPayload {
  current_password: string;
  new_password: string;
  confirm_password: string;
}

export const refreshAdminToken = createAsyncThunk(
  'auth/refreshAdminToken',
  async (_, { rejectWithValue }) => {
    try {
      const refreshToken = localStorage.getItem('biggift-refresh-token');
      if (!refreshToken) {
        return rejectWithValue('No refresh token found');
      }
      const response = await axios.post(`${API_BASE_URL}/api/v1/auth/admin/refresh`, {
        refresh_token: refreshToken
      }, {
        headers: { 'Content-Type': 'application/json' }
      });

      const data = response.data;
      const payload = data.data || data;
      const newToken = payload.access_token || data.access_token;
      const newRefreshToken = payload.refresh_token || data.refresh_token;

      if (newToken) {
        localStorage.setItem('biggift-token', newToken);
        if (newRefreshToken) {
          localStorage.setItem('biggift-refresh-token', newRefreshToken);
        }
        return { token: newToken };
      } else {
        return rejectWithValue(data.message || 'Token refresh failed');
      }
    } catch (error: any) {
      if (error.response?.data?.detail) {
        return rejectWithValue(error.response.data.detail);
      }
      return rejectWithValue(error.message || 'Token refresh failed');
    }
  }
);

export const logoutAdmin = createAsyncThunk(
  'auth/logoutAdmin',
  async (_, { rejectWithValue }) => {
    try {
      const refreshToken = localStorage.getItem('biggift-refresh-token');
      if (refreshToken) {
        await axios.post(`${API_BASE_URL}/api/v1/auth/admin/logout`, {
          refresh_token: refreshToken
        }, {
          headers: { 'Content-Type': 'application/json' }
        });
      }
      localStorage.removeItem('biggift-token');
      localStorage.removeItem('biggift-refresh-token');
      return true;
    } catch (error: any) {
      localStorage.removeItem('biggift-token');
      localStorage.removeItem('biggift-refresh-token');
      if (error.response?.data?.detail) {
        return rejectWithValue(error.response.data.detail);
      }
      return rejectWithValue(error.message || 'Logout failed');
    }
  }
);

export const forgotAdminPassword = createAsyncThunk(
  'auth/forgotAdminPassword',
  async (payload: ForgotPasswordPayload, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_BASE_URL}/api/v1/auth/admin/forgot-password`, payload, {
        headers: { 'Content-Type': 'application/json' }
      });
      return response.data;
    } catch (error: any) {
      if (error.response?.data?.detail) {
        return rejectWithValue(error.response.data.detail);
      }
      return rejectWithValue(error.message || 'Forgot password request failed');
    }
  }
);

export const resetAdminPassword = createAsyncThunk(
  'auth/resetAdminPassword',
  async (payload: ResetPasswordPayload, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_BASE_URL}/api/v1/auth/admin/reset-password`, payload, {
        headers: { 'Content-Type': 'application/json' }
      });
      return response.data;
    } catch (error: any) {
      if (error.response?.data?.detail) {
        return rejectWithValue(error.response.data.detail);
      }
      return rejectWithValue(error.message || 'Password reset failed');
    }
  }
);

export const changeAdminPassword = createAsyncThunk(
  'auth/changeAdminPassword',
  async (payload: ChangePasswordPayload, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem('biggift-token');
      const response = await axios.post(`${API_BASE_URL}/api/v1/auth/admin/change-password`, payload, {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        }
      });
      return response.data;
    } catch (error: any) {
      if (error.response?.data?.detail) {
        return rejectWithValue(error.response.data.detail);
      }
      return rejectWithValue(error.message || 'Change password failed');
    }
  }
);

export const loginVendor = createAsyncThunk(
  'auth/loginVendor',
  async (payload: LoginPayload, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_BASE_URL}/api/v1/auth/vendor/login`, {
        email: payload.email_address,
        password: payload.password
      }, {
        headers: { 'Content-Type': 'application/json' }
      });

      const data = response.data;
      const token = data.access_token || data.data?.access_token;

      if (token) {
        localStorage.setItem('biggift-token', token);
        localStorage.setItem('access_token', token);
        const refreshToken = data.refresh_token || data.data?.refresh_token;
        if (refreshToken) {
          localStorage.setItem('biggift-refresh-token', refreshToken);
        }

        // Fetch details of vendor customer profile
        const profileRes = await axios.get(`${API_BASE_URL}/api/v1/customer/profile/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const user = profileRes.data.data || profileRes.data;

        return {
          user,
          token
        };
      } else {
        return rejectWithValue(data.message || data.error || 'Login failed');
      }
    } catch (error: any) {
      if (error.response?.data?.error) {
        return rejectWithValue(error.response.data.error);
      }
      if (error.response?.data?.message) {
        return rejectWithValue(error.response.data.message);
      }
      if (error.response?.data?.detail) {
        return rejectWithValue(error.response.data.detail);
      }
      return rejectWithValue(error.message || 'Login failed');
    }
  }
);

export const loginEmployee = createAsyncThunk(
  'auth/loginEmployee',
  async (payload: LoginPayload, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_BASE_URL}/api/v1/auth/employee/login`, {
        email: payload.email_address,
        password: payload.password
      }, {
        headers: { 'Content-Type': 'application/json' }
      });

      const data = response.data;
      const token = data.access_token || data.data?.access_token;

      if (token) {
        localStorage.setItem('biggift-token', token);
        localStorage.setItem('access_token', token);
        const refreshToken = data.refresh_token || data.data?.refresh_token;
        if (refreshToken) {
          localStorage.setItem('biggift-refresh-token', refreshToken);
        }

        // Fetch details of employee profile
        const profileRes = await axios.get(`${API_BASE_URL}/api/v1/customer/profile/me`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const user = profileRes.data.data || profileRes.data;

        return {
          user,
          token
        };
      } else {
        return rejectWithValue(data.message || data.error || 'Login failed');
      }
    } catch (error: any) {
      if (error.response?.data?.error) {
        return rejectWithValue(error.response.data.error);
      }
      if (error.response?.data?.message) {
        return rejectWithValue(error.response.data.message);
      }
      if (error.response?.data?.detail) {
        return rejectWithValue(error.response.data.detail);
      }
      return rejectWithValue(error.message || 'Login failed');
    }
  }
);


export const refreshVendorToken = createAsyncThunk(
  'auth/refreshVendorToken',
  async (_, { rejectWithValue }) => {
    try {
      const refreshToken = localStorage.getItem('biggift-refresh-token');
      if (!refreshToken) {
        return rejectWithValue('No refresh token found');
      }
      const response = await axios.post(`${API_BASE_URL}/api/v1/auth/vendor/refresh`, {
        refresh_token: refreshToken
      }, {
        headers: { 'Content-Type': 'application/json' }
      });

      const data = response.data;
      const payload = data.data || data;
      const newToken = payload.access_token || data.access_token;
      const newRefreshToken = payload.refresh_token || data.refresh_token;

      if (newToken) {
        localStorage.setItem('biggift-token', newToken);
        if (newRefreshToken) {
          localStorage.setItem('biggift-refresh-token', newRefreshToken);
        }
        return { token: newToken };
      } else {
        return rejectWithValue(data.message || 'Token refresh failed');
      }
    } catch (error: any) {
      if (error.response?.data?.detail) {
        return rejectWithValue(error.response.data.detail);
      }
      return rejectWithValue(error.message || 'Token refresh failed');
    }
  }
);

export const logoutVendor = createAsyncThunk(
  'auth/logoutVendor',
  async (_, { rejectWithValue }) => {
    try {
      const refreshToken = localStorage.getItem('biggift-refresh-token');
      if (refreshToken) {
        await axios.post(`${API_BASE_URL}/api/v1/auth/vendor/logout`, {
          refresh_token: refreshToken
        }, {
          headers: { 'Content-Type': 'application/json' }
        });
      }
      localStorage.removeItem('biggift-token');
      localStorage.removeItem('biggift-refresh-token');
      return true;
    } catch (error: any) {
      localStorage.removeItem('biggift-token');
      localStorage.removeItem('biggift-refresh-token');
      if (error.response?.data?.detail) {
        return rejectWithValue(error.response.data.detail);
      }
      return rejectWithValue(error.message || 'Logout failed');
    }
  }
);

export const forgotVendorPassword = createAsyncThunk(
  'auth/forgotVendorPassword',
  async (payload: ForgotPasswordPayload, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_BASE_URL}/api/v1/auth/vendor/forgot-password`, payload, {
        headers: { 'Content-Type': 'application/json' }
      });
      return response.data;
    } catch (error: any) {
      if (error.response?.data?.detail) {
        return rejectWithValue(error.response.data.detail);
      }
      return rejectWithValue(error.message || 'Forgot password request failed');
    }
  }
);

export const resetVendorPassword = createAsyncThunk(
  'auth/resetVendorPassword',
  async (payload: ResetPasswordPayload, { rejectWithValue }) => {
    try {
      const response = await axios.post(`${API_BASE_URL}/api/v1/auth/vendor/reset-password`, payload, {
        headers: { 'Content-Type': 'application/json' }
      });
      return response.data;
    } catch (error: any) {
      if (error.response?.data?.detail) {
        return rejectWithValue(error.response.data.detail);
      }
      return rejectWithValue(error.message || 'Password reset failed');
    }
  }
);

export const changeVendorPassword = createAsyncThunk(
  'auth/changeVendorPassword',
  async (payload: ChangePasswordPayload, { rejectWithValue }) => {
    try {
      const response = await axiosClient.post('/api/v1/auth/vendor/change-password', payload);
      return response.data;
    } catch (error: any) {
      if (error.response?.data?.detail) {
        return rejectWithValue(error.response.data.detail);
      }
      return rejectWithValue(error.message || 'Change password failed');
    }
  }
);

export const refreshCustomerToken = createAsyncThunk(
  'auth/refreshCustomerToken',
  async (_, { rejectWithValue }) => {
    try {
      const refreshToken = localStorage.getItem('biggift-refresh-token');
      if (!refreshToken) {
        return rejectWithValue('No refresh token found');
      }
      const response = await axios.post(`${API_BASE_URL}/api/v1/auth/refresh`, {
        refresh_token: refreshToken
      }, {
        headers: { 'Content-Type': 'application/json' }
      });

      const data = response.data;
      const payload = data.data || data;
      const newToken = payload.access_token || data.access_token;
      const newRefreshToken = payload.refresh_token || data.refresh_token;

      if (newToken) {
        localStorage.setItem('biggift-token', newToken);
        if (newRefreshToken) {
          localStorage.setItem('biggift-refresh-token', newRefreshToken);
        }
        return { token: newToken };
      } else {
        return rejectWithValue(data.message || 'Token refresh failed');
      }
    } catch (error: any) {
      if (error.response?.data?.detail) {
        return rejectWithValue(error.response.data.detail);
      }
      return rejectWithValue(error.message || 'Token refresh failed');
    }
  }
);

export const logoutCustomer = createAsyncThunk(
  'auth/logoutCustomer',
  async (_, { rejectWithValue }) => {
    try {
      const refreshToken = localStorage.getItem('biggift-refresh-token');
      if (refreshToken) {
        await axios.post(`${API_BASE_URL}/api/v1/auth/logout`, {
          refresh_token: refreshToken
        }, {
          headers: { 'Content-Type': 'application/json' }
        });
      }
      localStorage.removeItem('biggift-token');
      localStorage.removeItem('biggift-refresh-token');
      return true;
    } catch (error: any) {
      localStorage.removeItem('biggift-token');
      localStorage.removeItem('biggift-refresh-token');
      if (error.response?.data?.detail) {
        return rejectWithValue(error.response.data.detail);
      }
      return rejectWithValue(error.message || 'Logout failed');
    }
  }
);

export const forgotCustomerPassword = createAsyncThunk(
  'auth/forgotCustomerPassword',
  async (payload: ForgotPasswordPayload, { rejectWithValue }) => {
    try {
      const response = await axiosClient.post('/api/v1/auth/forgot-password', payload);
      return response.data;
    } catch (error: any) {
      if (error.response?.data?.detail) {
        return rejectWithValue(error.response.data.detail);
      }
      return rejectWithValue(error.message || 'Forgot password request failed');
    }
  }
);

export const resetCustomerPassword = createAsyncThunk(
  'auth/resetCustomerPassword',
  async (payload: ResetPasswordPayload, { rejectWithValue }) => {
    try {
      const response = await axiosClient.post('/api/v1/auth/reset-password', payload);
      return response.data;
    } catch (error: any) {
      if (error.response?.data?.detail) {
        return rejectWithValue(error.response.data.detail);
      }
      return rejectWithValue(error.message || 'Password reset failed');
    }
  }
);

export const changeCustomerPassword = createAsyncThunk(
  'auth/changeCustomerPassword',
  async (payload: ChangePasswordPayload, { rejectWithValue }) => {
    try {
      const response = await axiosClient.post('/api/v1/auth/change-password', payload);
      return response.data;
    } catch (error: any) {
      if (error.response?.data?.detail) {
        return rejectWithValue(error.response.data.detail);
      }
      return rejectWithValue(error.message || 'Change password failed');
    }
  }
);

const initialState: AuthState = {
  user: null,
  normalUser: localStorage.getItem('biggift-normal-user')
    ? JSON.parse(localStorage.getItem('biggift-normal-user')!)
    : null,
  token: localStorage.getItem('biggift-token') || null,
  loading: false,
  error: null
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearError(state) {
      state.error = null
    },
    logout(state) {
      console.log("Logout reducer triggered - clearing state");
      state.user = null;
      state.normalUser = null;
      state.token = null;
      state.loading = false;
      state.error = null;
      localStorage.removeItem('biggift-normal-user');
      localStorage.removeItem('biggift-token');
      localStorage.removeItem('access_token');
      localStorage.removeItem('biggift-refresh-token');
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginUser.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(loginUser.fulfilled, (state, action: PayloadAction<{ user: User; token: string }>) => {
        state.loading = false
        state.user = action.payload.user
        state.token = action.payload.token
        state.error = null
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload as string || 'Login failed'
      })
      .addCase(registerUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action: PayloadAction<any>) => {
        state.loading = false;
        state.user = action.payload; // Save user data on registration success
        state.error = null;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string || 'Registration failed';
      })
      .addCase(loginNormalUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginNormalUser.fulfilled, (state, action: PayloadAction<{ user: NormalUser; token: string }>) => {
        state.loading = false;
        state.user = null;
        state.normalUser = action.payload.user;
        state.token = action.payload.token;
        state.error = null;
        localStorage.setItem('biggift-normal-user', JSON.stringify(action.payload.user));
      })
      .addCase(loginNormalUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string || 'Login failed';
      })

      // Super Admin Token Refresh
      .addCase(refreshAdminToken.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(refreshAdminToken.fulfilled, (state, action: PayloadAction<{ token: string }>) => {
        state.loading = false;
        state.token = action.payload.token;
        state.error = null;
      })
      .addCase(refreshAdminToken.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string || 'Refresh token failed';
      })

      // Super Admin Logout
      .addCase(logoutAdmin.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(logoutAdmin.fulfilled, (state) => {
        state.loading = false;
        state.user = null;
        state.token = null;
        state.error = null;
      })
      .addCase(logoutAdmin.rejected, (state, action) => {
        state.loading = false;
        state.user = null;
        state.token = null;
        state.error = action.payload as string || 'Logout failed';
      })

      // Forgot Password
      .addCase(forgotAdminPassword.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(forgotAdminPassword.fulfilled, (state) => {
        state.loading = false;
        state.error = null;
      })
      .addCase(forgotAdminPassword.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string || 'Forgot password request failed';
      })

      // Reset Password
      .addCase(resetAdminPassword.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(resetAdminPassword.fulfilled, (state) => {
        state.loading = false;
        state.error = null;
      })
      .addCase(resetAdminPassword.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string || 'Password reset failed';
      })

      // Change Password
      .addCase(changeAdminPassword.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(changeAdminPassword.fulfilled, (state) => {
        state.loading = false;
        state.error = null;
      })
      .addCase(changeAdminPassword.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string || 'Change password failed';
      })

      // Vendor Login
      .addCase(loginVendor.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginVendor.fulfilled, (state, action: PayloadAction<{ user: User; token: string }>) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.error = null;
      })
      .addCase(loginVendor.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string || 'Login failed';
      })

      // Employee Login
      .addCase(loginEmployee.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginEmployee.fulfilled, (state, action: PayloadAction<{ user: User; token: string }>) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.error = null;
      })
      .addCase(loginEmployee.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string || 'Login failed';
      })


      // Vendor Token Refresh
      .addCase(refreshVendorToken.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(refreshVendorToken.fulfilled, (state, action: PayloadAction<{ token: string }>) => {
        state.loading = false;
        state.token = action.payload.token;
        state.error = null;
      })
      .addCase(refreshVendorToken.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string || 'Refresh token failed';
      })

      // Vendor Logout
      .addCase(logoutVendor.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(logoutVendor.fulfilled, (state) => {
        state.loading = false;
        state.user = null;
        state.token = null;
        state.error = null;
      })
      .addCase(logoutVendor.rejected, (state, action) => {
        state.loading = false;
        state.user = null;
        state.token = null;
        state.error = action.payload as string || 'Logout failed';
      })

      // Vendor Forgot Password
      .addCase(forgotVendorPassword.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(forgotVendorPassword.fulfilled, (state) => {
        state.loading = false;
        state.error = null;
      })
      .addCase(forgotVendorPassword.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string || 'Forgot password request failed';
      })

      // Vendor Reset Password
      .addCase(resetVendorPassword.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(resetVendorPassword.fulfilled, (state) => {
        state.loading = false;
        state.error = null;
      })
      .addCase(resetVendorPassword.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string || 'Password reset failed';
      })

      // Vendor Change Password
      .addCase(changeVendorPassword.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(changeVendorPassword.fulfilled, (state) => {
        state.loading = false;
        state.error = null;
      })
      .addCase(changeVendorPassword.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string || 'Change password failed';
      })

      // Customer Token Refresh
      .addCase(refreshCustomerToken.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(refreshCustomerToken.fulfilled, (state, action: PayloadAction<{ token: string }>) => {
        state.loading = false;
        state.token = action.payload.token;
        state.error = null;
      })
      .addCase(refreshCustomerToken.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string || 'Refresh token failed';
      })

      // Customer Logout
      .addCase(logoutCustomer.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(logoutCustomer.fulfilled, (state) => {
        state.loading = false;
        state.normalUser = null;
        state.token = null;
        state.error = null;
        localStorage.removeItem('biggift-normal-user');
        localStorage.removeItem('biggift-token');
        localStorage.removeItem('biggift-refresh-token');
      })
      .addCase(logoutCustomer.rejected, (state, action) => {
        state.loading = false;
        state.normalUser = null;
        state.token = null;
        state.error = action.payload as string || 'Logout failed';
        localStorage.removeItem('biggift-normal-user');
        localStorage.removeItem('biggift-token');
        localStorage.removeItem('biggift-refresh-token');
      })

      // Customer Forgot Password
      .addCase(forgotCustomerPassword.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(forgotCustomerPassword.fulfilled, (state) => {
        state.loading = false;
        state.error = null;
      })
      .addCase(forgotCustomerPassword.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string || 'Forgot password request failed';
      })

      // Customer Reset Password
      .addCase(resetCustomerPassword.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(resetCustomerPassword.fulfilled, (state) => {
        state.loading = false;
        state.error = null;
      })
      .addCase(resetCustomerPassword.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string || 'Password reset failed';
      })

      // Customer Change Password
      .addCase(changeCustomerPassword.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(changeCustomerPassword.fulfilled, (state) => {
        state.loading = false;
        state.error = null;
      })
      .addCase(changeCustomerPassword.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string || 'Change password failed';
      });
  }
})

export const { clearError, logout } = authSlice.actions
export default authSlice.reducer
