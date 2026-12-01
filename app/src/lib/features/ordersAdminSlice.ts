import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import ordersAdminApi, {
  OrderRead,
  PaginatedOrders,
  PaginationMeta,
  ListOrdersParams,
  OrderStatus,
} from '@/api/ordersAdminApi';

// ─── State ───────────────────────────────────────────────────────────────────

export interface OrdersAdminState {
  orders: OrderRead[];
  pagination: PaginationMeta | null;
  loading: boolean;
  actionLoading: boolean;
  error: string | null;
  successMessage: string | null;
}

const initialState: OrdersAdminState = {
  orders: [],
  pagination: null,
  loading: false,
  actionLoading: false,
  error: null,
  successMessage: null,
};

// ─── Thunks ──────────────────────────────────────────────────────────────────

export const fetchAdminOrders = createAsyncThunk(
  'ordersAdmin/fetchAdminOrders',
  async (params: ListOrdersParams | undefined, { rejectWithValue }) => {
    try {
      return await ordersAdminApi.listOrders(params);
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.detail || error.message || 'Failed to fetch orders',
      );
    }
  },
);

export const cancelAdminOrder = createAsyncThunk(
  'ordersAdmin/cancelAdminOrder',
  async ({ orderId, reason }: { orderId: number; reason: string }, { rejectWithValue }) => {
    try {
      return await ordersAdminApi.cancelOrder(orderId, reason);
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.detail || error.message || 'Failed to cancel order',
      );
    }
  },
);

export const markOrderShipped = createAsyncThunk(
  'ordersAdmin/markOrderShipped',
  async (
    payload: { orderId: number; courierName: string; trackingNumber: string; trackingUrl?: string },
    { rejectWithValue },
  ) => {
    try {
      return await ordersAdminApi.markShipped(
        payload.orderId,
        payload.courierName,
        payload.trackingNumber,
        payload.trackingUrl,
      );
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.detail || error.message || 'Failed to mark order as shipped',
      );
    }
  },
);

export const markOrderDelivered = createAsyncThunk(
  'ordersAdmin/markOrderDelivered',
  async (
    { orderId, deliveryNotes }: { orderId: number; deliveryNotes?: string },
    { rejectWithValue },
  ) => {
    try {
      return await ordersAdminApi.markDelivered(orderId, deliveryNotes);
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.detail || error.message || 'Failed to mark order as delivered',
      );
    }
  },
);

// ─── Helpers ─────────────────────────────────────────────────────────────────

function patchOrderInList(orders: OrderRead[], updated: OrderRead): OrderRead[] {
  return orders.map((o) => (o.id === updated.id ? updated : o));
}

// ─── Slice ───────────────────────────────────────────────────────────────────

const ordersAdminSlice = createSlice({
  name: 'ordersAdmin',
  initialState,
  reducers: {
    clearOrdersError(state) {
      state.error = null;
    },
    clearOrdersSuccess(state) {
      state.successMessage = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // fetchAdminOrders
      .addCase(fetchAdminOrders.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAdminOrders.fulfilled, (state, action: PayloadAction<PaginatedOrders>) => {
        state.loading = false;
        state.orders = action.payload.data;
        state.pagination = action.payload.meta;
      })
      .addCase(fetchAdminOrders.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || 'Failed to fetch orders';
      })

      // cancelAdminOrder
      .addCase(cancelAdminOrder.pending, (state) => {
        state.actionLoading = true;
        state.error = null;
      })
      .addCase(cancelAdminOrder.fulfilled, (state, action: PayloadAction<OrderRead>) => {
        state.actionLoading = false;
        state.successMessage = `Order #${action.payload.order_number} cancelled.`;
        state.orders = patchOrderInList(state.orders, action.payload);
      })
      .addCase(cancelAdminOrder.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = (action.payload as string) || 'Failed to cancel order';
      })

      // markOrderShipped
      .addCase(markOrderShipped.pending, (state) => {
        state.actionLoading = true;
        state.error = null;
      })
      .addCase(markOrderShipped.fulfilled, (state, action: PayloadAction<OrderRead>) => {
        state.actionLoading = false;
        state.successMessage = `Order #${action.payload.order_number} marked as shipped.`;
        state.orders = patchOrderInList(state.orders, action.payload);
      })
      .addCase(markOrderShipped.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = (action.payload as string) || 'Failed to mark as shipped';
      })

      // markOrderDelivered
      .addCase(markOrderDelivered.pending, (state) => {
        state.actionLoading = true;
        state.error = null;
      })
      .addCase(markOrderDelivered.fulfilled, (state, action: PayloadAction<OrderRead>) => {
        state.actionLoading = false;
        state.successMessage = `Order #${action.payload.order_number} marked as delivered.`;
        state.orders = patchOrderInList(state.orders, action.payload);
      })
      .addCase(markOrderDelivered.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = (action.payload as string) || 'Failed to mark as delivered';
      });
  },
});

export const { clearOrdersError, clearOrdersSuccess } = ordersAdminSlice.actions;
export default ordersAdminSlice.reducer;
