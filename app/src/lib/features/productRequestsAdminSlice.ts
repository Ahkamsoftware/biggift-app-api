import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import productRequestsAdminApi, {
  ProductRequestRead,
  ProductRequestStatusUpdate,
  ListProductRequestsParams,
} from '@/api/productRequestsAdminApi';

// ─── State ───────────────────────────────────────────────────────────────────

export interface ProductRequestsAdminState {
  requests: ProductRequestRead[];
  loading: boolean;
  actionLoading: boolean;
  error: string | null;
  successMessage: string | null;
}

const initialState: ProductRequestsAdminState = {
  requests: [],
  loading: false,
  actionLoading: false,
  error: null,
  successMessage: null,
};

// ─── Thunks ──────────────────────────────────────────────────────────────────

export const fetchProductRequests = createAsyncThunk(
  'productRequestsAdmin/fetchProductRequests',
  async (params: ListProductRequestsParams | undefined, { rejectWithValue }) => {
    try {
      return await productRequestsAdminApi.listProductRequests(params);
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.detail || error.message || 'Failed to fetch product requests',
      );
    }
  },
);

export const updateProductRequestStatus = createAsyncThunk(
  'productRequestsAdmin/updateProductRequestStatus',
  async (
    { requestId, data }: { requestId: number; data: ProductRequestStatusUpdate },
    { rejectWithValue },
  ) => {
    try {
      return await productRequestsAdminApi.updateRequestStatus(requestId, data);
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.detail || error.message || 'Failed to update request status',
      );
    }
  },
);

// ─── Slice ───────────────────────────────────────────────────────────────────

const productRequestsAdminSlice = createSlice({
  name: 'productRequestsAdmin',
  initialState,
  reducers: {
    clearRequestsError(state) {
      state.error = null;
    },
    clearRequestsSuccess(state) {
      state.successMessage = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // fetchProductRequests
      .addCase(fetchProductRequests.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(
        fetchProductRequests.fulfilled,
        (state, action: PayloadAction<ProductRequestRead[]>) => {
          state.loading = false;
          state.requests = action.payload;
        },
      )
      .addCase(fetchProductRequests.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || 'Failed to fetch product requests';
      })

      // updateProductRequestStatus
      .addCase(updateProductRequestStatus.pending, (state) => {
        state.actionLoading = true;
        state.error = null;
      })
      .addCase(
        updateProductRequestStatus.fulfilled,
        (state, action: PayloadAction<ProductRequestRead>) => {
          state.actionLoading = false;
          state.successMessage = `Request #${action.payload.id} status updated to ${action.payload.status}.`;
          // Patch the list in-place
          const idx = state.requests.findIndex((r) => r.id === action.payload.id);
          if (idx !== -1) state.requests[idx] = action.payload;
        },
      )
      .addCase(updateProductRequestStatus.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = (action.payload as string) || 'Failed to update request status';
      });
  },
});

export const { clearRequestsError, clearRequestsSuccess } = productRequestsAdminSlice.actions;
export default productRequestsAdminSlice.reducer;
