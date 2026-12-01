import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import settingsApi, {
  SystemSettingResponse,
  SystemSettingUpdate,
} from '@/api/settingsApi';

// ─── State ───────────────────────────────────────────────────────────────────

export interface SettingsState {
  settings: SystemSettingResponse[];
  groupValues: Record<string, unknown>;
  loading: boolean;
  actionLoading: boolean;
  error: string | null;
  successMessage: string | null;
}

const initialState: SettingsState = {
  settings: [],
  groupValues: {},
  loading: false,
  actionLoading: false,
  error: null,
  successMessage: null,
};

// ─── Thunks ──────────────────────────────────────────────────────────────────

export const fetchSettings = createAsyncThunk(
  'settings/fetchSettings',
  async (group?: string, { rejectWithValue }) => {
    try {
      return await settingsApi.listSettings(group);
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.detail || error.message || 'Failed to fetch settings',
      );
    }
  },
);

export const updateSetting = createAsyncThunk(
  'settings/updateSetting',
  async (
    { key, data }: { key: string; data: SystemSettingUpdate },
    { rejectWithValue },
  ) => {
    try {
      return await settingsApi.updateSetting(key, data);
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.detail || error.message || 'Failed to update setting',
      );
    }
  },
);

export const fetchGroupValues = createAsyncThunk(
  'settings/fetchGroupValues',
  async (group: string, { rejectWithValue }) => {
    try {
      return await settingsApi.getGroupValues(group);
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.detail || error.message || 'Failed to fetch group values',
      );
    }
  },
);

// ─── Slice ───────────────────────────────────────────────────────────────────

const settingsSlice = createSlice({
  name: 'settings',
  initialState,
  reducers: {
    clearSettingsError(state) {
      state.error = null;
    },
    clearSuccessMessage(state) {
      state.successMessage = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // fetchSettings
      .addCase(fetchSettings.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(
        fetchSettings.fulfilled,
        (state, action: PayloadAction<SystemSettingResponse[]>) => {
          state.loading = false;
          state.settings = action.payload;
        },
      )
      .addCase(fetchSettings.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || 'Failed to fetch settings';
      })

      // updateSetting
      .addCase(updateSetting.pending, (state) => {
        state.actionLoading = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(
        updateSetting.fulfilled,
        (state, action: PayloadAction<SystemSettingResponse>) => {
          state.actionLoading = false;
          state.successMessage = `Setting "${action.payload.key}" updated successfully.`;
          // Patch the in-memory list so the UI reflects the change without a refetch
          const idx = state.settings.findIndex((s) => s.key === action.payload.key);
          if (idx !== -1) {
            state.settings[idx] = action.payload;
          }
        },
      )
      .addCase(updateSetting.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = (action.payload as string) || 'Failed to update setting';
      })

      // fetchGroupValues
      .addCase(fetchGroupValues.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(
        fetchGroupValues.fulfilled,
        (state, action: PayloadAction<Record<string, unknown>>) => {
          state.loading = false;
          state.groupValues = action.payload;
        },
      )
      .addCase(fetchGroupValues.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || 'Failed to fetch group values';
      });
  },
});

export const { clearSettingsError, clearSuccessMessage } = settingsSlice.actions;
export default settingsSlice.reducer;
