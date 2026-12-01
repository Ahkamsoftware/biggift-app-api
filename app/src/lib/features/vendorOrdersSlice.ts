import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import vendorOrdersApi, {
  VendorOrderResponse,
  PaginatedVendorOrders,
  PaginationMeta,
  ListVendorOrdersParams,
} from '@/api/vendorOrdersApi';

export interface VendorOrdersState {
  orders: VendorOrderResponse[];
  pagination: PaginationMeta | null;
  selectedOrder: VendorOrderResponse | null;
  loading: boolean;
  error: string | null;
}

const initialState: VendorOrdersState = {
  orders: [],
  pagination: null,
  selectedOrder: null,
  loading: false,
  error: null,
};

export const fetchVendorOrders = createAsyncThunk(
  'vendorOrders/fetchVendorOrders',
  async (params: ListVendorOrdersParams | undefined, { rejectWithValue }) => {
    try {
      return await vendorOrdersApi.listOrders(params);
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.detail || error.message || 'Failed to fetch vendor orders',
      );
    }
  },
);

export const fetchVendorOrderDetail = createAsyncThunk(
  'vendorOrders/fetchVendorOrderDetail',
  async (orderId: number, { rejectWithValue }) => {
    try {
      return await vendorOrdersApi.getOrder(orderId);
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.detail || error.message || 'Failed to fetch vendor order detail',
      );
    }
  },
);

const vendorOrdersSlice = createSlice({
  name: 'vendorOrders',
  initialState,
  reducers: {
    clearVendorOrdersError(state) {
      state.error = null;
    },
    clearSelectedOrder(state) {
      state.selectedOrder = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // fetchVendorOrders
      .addCase(fetchVendorOrders.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchVendorOrders.fulfilled, (state, action: PayloadAction<PaginatedVendorOrders>) => {
        state.loading = false;
        state.orders = action.payload.data || [];
        state.pagination = action.payload.meta || null;
      })
      .addCase(fetchVendorOrders.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || 'Failed to fetch vendor orders';
      })

      // fetchVendorOrderDetail
      .addCase(fetchVendorOrderDetail.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchVendorOrderDetail.fulfilled, (state, action: PayloadAction<VendorOrderResponse>) => {
        state.loading = false;
        state.selectedOrder = action.payload;
      })
      .addCase(fetchVendorOrderDetail.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || 'Failed to fetch order detail';
      });
  },
});

export const { clearVendorOrdersError, clearSelectedOrder } = vendorOrdersSlice.actions;
export default vendorOrdersSlice.reducer;
