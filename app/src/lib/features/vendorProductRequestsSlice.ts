import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import vendorProductRequestsApi, {
  ProductRequestResponse,
  ProductRequestCreate,
  PaginatedProductRequests,
  ListMyRequestsParams,
} from '@/api/vendorProductRequestsApi';

export interface VendorProductRequestsState {
  requests: ProductRequestResponse[];
  loading: boolean;
  actionLoading: boolean;
  error: string | null;
  successMessage: string | null;
  pagination: {
    page: number;
    page_size: number;
    total: number;
    total_pages: number;
  } | null;
}

const initialState: VendorProductRequestsState = {
  requests: [],
  loading: false,
  actionLoading: false,
  error: null,
  successMessage: null,
  pagination: null,
};

export const fetchMyProductRequests = createAsyncThunk(
  'vendorProductRequests/fetchMyProductRequests',
  async (params: ListMyRequestsParams | undefined, { rejectWithValue }) => {
    try {
      return await vendorProductRequestsApi.listMyRequests(params);
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.detail || error.message || 'Failed to fetch product requests',
      );
    }
  },
);

export const submitProductRequest = createAsyncThunk(
  'vendorProductRequests/submitProductRequest',
  async (data: ProductRequestCreate, { rejectWithValue }) => {
    try {
      return await vendorProductRequestsApi.createRequest(data);
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.detail || error.message || 'Failed to submit product request',
      );
    }
  },
);

const vendorProductRequestsSlice = createSlice({
  name: 'vendorProductRequests',
  initialState,
  reducers: {
    clearProductRequestError(state) {
      state.error = null;
    },
    clearProductRequestSuccess(state) {
      state.successMessage = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // fetchMyProductRequests
      .addCase(fetchMyProductRequests.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMyProductRequests.fulfilled, (state, action: PayloadAction<any>) => {
        state.loading = false;
        // In backend, getMyRequests response might be direct list or PaginatedResponse
        if (action.payload && Array.isArray(action.payload.data)) {
          state.requests = action.payload.data;
          state.pagination = action.payload.meta || null;
        } else if (Array.isArray(action.payload)) {
          state.requests = action.payload;
          state.pagination = null;
        } else {
          state.requests = [];
          state.pagination = null;
        }
      })
      .addCase(fetchMyProductRequests.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || 'Failed to load product requests';
      })

      // submitProductRequest
      .addCase(submitProductRequest.pending, (state) => {
        state.actionLoading = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(submitProductRequest.fulfilled, (state, action: PayloadAction<ProductRequestResponse>) => {
        state.actionLoading = false;
        state.requests.unshift(action.payload);
        state.successMessage = 'Product request submitted successfully!';
      })
      .addCase(submitProductRequest.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = (action.payload as string) || 'Failed to submit product request';
      });
  },
});

export const { clearProductRequestError, clearProductRequestSuccess } = vendorProductRequestsSlice.actions;
export default vendorProductRequestsSlice.reducer;
