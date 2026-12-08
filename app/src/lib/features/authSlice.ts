import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { getAccessToken } from '@/lib/session';

/**
 * Profile of the signed-in admin, kept in memory for display.
 * Tokens are owned by `@/lib/session`; this slice never writes storage.
 */
export interface AdminUser {
  id: number;
  name: string;
  email: string;
  phone: string;
  user_type: string;
  is_superuser: boolean;
  permissions: string[] | Record<string, unknown> | null;
}

interface AuthState {
  user: AdminUser | null;
  token: string | null;
  loading: boolean;
  error: string | null;
}

const initialState: AuthState = {
  user: null,
  token: getAccessToken(),
  loading: false,
  error: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setUser: (state, action: PayloadAction<{ user: AdminUser; token: string }>) => {
      state.user = action.payload.user;
      state.token = action.payload.token;
      state.error = null;
    },
    logoutUser: (state) => {
      state.user = null;
      state.token = null;
      state.error = null;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
});

export const { setUser, logoutUser, clearError } = authSlice.actions;
export default authSlice.reducer;
