import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import dashboardApi, { DashboardMetrics, PendingTask, RecentActivity, TopProduct, DashboardResponse } from '@/api/dashboardApi';

export interface DashboardState {
  metrics: DashboardMetrics | null;
  pendingTasks: PendingTask[];
  recentActivities: RecentActivity[];
  topProducts: TopProduct[];
  loading: boolean;
  error: string | null;
}

const initialState: DashboardState = {
  metrics: null,
  pendingTasks: [],
  recentActivities: [],
  topProducts: [],
  loading: false,
  error: null
};

export const fetchDashboardData = createAsyncThunk(
  'dashboard/fetchDashboardData',
  async (_, { rejectWithValue }) => {
    try {
      const response = await dashboardApi.getDashboardData();
      return response;
    } catch (error: any) {
      if (error.response?.data?.detail) {
        return rejectWithValue(error.response.data.detail);
      }
      if (error.response?.data?.message) {
        return rejectWithValue(error.response.data.message);
      }
      return rejectWithValue(error.message || 'Failed to fetch dashboard data');
    }
  }
);

const dashboardSlice = createSlice({
  name: 'dashboard',
  initialState,
  reducers: {
    clearDashboardError(state) {
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDashboardData.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchDashboardData.fulfilled, (state, action: PayloadAction<DashboardResponse>) => {
        state.loading = false;
        const data = action.payload.data;
        state.metrics = data.metrics || null;
        state.pendingTasks = data.pending_tasks || [];
        state.recentActivities = data.recent_activities || [];
        state.topProducts = data.top_products || [];
        state.error = null;
      })
      .addCase(fetchDashboardData.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string || 'Failed to fetch dashboard data';
      });
  }
});

export const { clearDashboardError } = dashboardSlice.actions;
export default dashboardSlice.reducer;
