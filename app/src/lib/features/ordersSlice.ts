import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { ordersApi } from '../../api/ordersApi';
import { Order } from '../../types/Profile';
import { addToCart } from './cartSlice';
import type { Product } from '../../api/api';

interface OrdersState {
  orders: Order[];
  loading: boolean;
  error: string | null;
}

const initialState: OrdersState = {
  orders: [],
  loading: false,
  error: null,
};

export const fetchOrders = createAsyncThunk(
  'orders/fetchOrders',
  async () => {
    const response = await ordersApi.getOrders();
    return response;
  }
);

/** Put an order's items back in the cart (each line at its original quantity). */
export const reorderItems = createAsyncThunk(
  'orders/reorder',
  async (order: Order, { dispatch }) => {
    let added = 0;
    for (const item of order.items) {
      if (!item.productId) continue;
      try {
        await dispatch(
          addToCart({
            product: {
              id: item.productId,
              name: item.name,
              price: item.price,
              image: item.image,
            } as Product,
            quantity: item.qty,
          })
        ).unwrap();
        added += 1;
      } catch {
        // Product unavailable now: skip it, report the count.
      }
    }
    return { added, total: order.items.length };
  }
);

export const cancelOrder = createAsyncThunk(
  'orders/cancel',
  async (payload: { orderId: string; reason: string }) => ordersApi.cancel(payload.orderId, payload.reason)
);

const ordersSlice = createSlice({
  name: 'orders',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchOrders.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchOrders.fulfilled, (state, action) => {
        state.loading = false;
        state.orders = action.payload;
      })
      .addCase(fetchOrders.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to fetch orders';
      })
      .addCase(cancelOrder.fulfilled, (state, action) => {
        state.orders = state.orders.map((o) => (o.id === action.payload.id ? { ...o, ...action.payload, items: action.payload.items.length ? action.payload.items : o.items } : o));
      });
  },
});

export const { clearError } = ordersSlice.actions;
export default ordersSlice.reducer;