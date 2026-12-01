import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import walletAdminApi, {
  WalletTransaction,
  WalletBalance,
  TrackerMetrics,
  GenerateVouchersPayload,
  AllocateVoucherPayload,
  BulkAllocatePayload,
  ListTransactionsParams,
} from '@/api/walletAdminApi';

// ─── State ───────────────────────────────────────────────────────────────────

export interface WalletAdminState {
  transactions: WalletTransaction[];
  balance: WalletBalance | null;
  metrics: TrackerMetrics | null;
  loading: boolean;
  actionLoading: boolean;
  error: string | null;
  successMessage: string | null;
}

const initialState: WalletAdminState = {
  transactions: [],
  balance: null,
  metrics: null,
  loading: false,
  actionLoading: false,
  error: null,
  successMessage: null,
};

// ─── Thunks ──────────────────────────────────────────────────────────────────

export const fetchWalletTransactions = createAsyncThunk(
  'walletAdmin/fetchWalletTransactions',
  async (params: ListTransactionsParams | undefined, { rejectWithValue }) => {
    try {
      return await walletAdminApi.getTransactions(params);
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.detail || error.message || 'Failed to fetch transactions',
      );
    }
  },
);

export const fetchWalletBalance = createAsyncThunk(
  'walletAdmin/fetchWalletBalance',
  async (_, { rejectWithValue }) => {
    try {
      return await walletAdminApi.getBalance();
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.detail || error.message || 'Failed to fetch wallet balance',
      );
    }
  },
);

export const fetchTrackerMetrics = createAsyncThunk(
  'walletAdmin/fetchTrackerMetrics',
  async (_, { rejectWithValue }) => {
    try {
      return await walletAdminApi.getTrackerMetrics();
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.detail || error.message || 'Failed to fetch tracker metrics',
      );
    }
  },
);

export const generateVouchers = createAsyncThunk(
  'walletAdmin/generateVouchers',
  async (payload: GenerateVouchersPayload, { rejectWithValue }) => {
    try {
      return await walletAdminApi.generateVouchers(payload);
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.detail || error.message || 'Failed to generate vouchers',
      );
    }
  },
);

export const allocateVoucher = createAsyncThunk(
  'walletAdmin/allocateVoucher',
  async (payload: AllocateVoucherPayload, { rejectWithValue }) => {
    try {
      return await walletAdminApi.allocateToEmployee(payload);
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.detail || error.message || 'Failed to allocate voucher',
      );
    }
  },
);

export const bulkAllocateVouchers = createAsyncThunk(
  'walletAdmin/bulkAllocateVouchers',
  async (payload: BulkAllocatePayload, { rejectWithValue }) => {
    try {
      return await walletAdminApi.bulkAllocate(payload);
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.detail || error.message || 'Failed to bulk allocate vouchers',
      );
    }
  },
);

// ─── Slice ───────────────────────────────────────────────────────────────────

const walletAdminSlice = createSlice({
  name: 'walletAdmin',
  initialState,
  reducers: {
    clearWalletError(state) {
      state.error = null;
    },
    clearWalletSuccess(state) {
      state.successMessage = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // fetchWalletTransactions
      .addCase(fetchWalletTransactions.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(
        fetchWalletTransactions.fulfilled,
        (state, action: PayloadAction<WalletTransaction[]>) => {
          state.loading = false;
          state.transactions = action.payload;
        },
      )
      .addCase(fetchWalletTransactions.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || 'Failed to fetch transactions';
      })

      // fetchWalletBalance
      .addCase(fetchWalletBalance.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchWalletBalance.fulfilled, (state, action: PayloadAction<WalletBalance>) => {
        state.loading = false;
        state.balance = action.payload;
      })
      .addCase(fetchWalletBalance.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || 'Failed to fetch balance';
      })

      // fetchTrackerMetrics
      .addCase(fetchTrackerMetrics.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchTrackerMetrics.fulfilled, (state, action: PayloadAction<TrackerMetrics>) => {
        state.loading = false;
        state.metrics = action.payload;
      })
      .addCase(fetchTrackerMetrics.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || 'Failed to fetch metrics';
      })

      // generateVouchers
      .addCase(generateVouchers.pending, (state) => {
        state.actionLoading = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(generateVouchers.fulfilled, (state) => {
        state.actionLoading = false;
        state.successMessage = 'Vouchers generated successfully!';
      })
      .addCase(generateVouchers.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = (action.payload as string) || 'Failed to generate vouchers';
      })

      // allocateVoucher
      .addCase(allocateVoucher.pending, (state) => {
        state.actionLoading = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(allocateVoucher.fulfilled, (state) => {
        state.actionLoading = false;
        state.successMessage = 'Voucher allocated successfully!';
      })
      .addCase(allocateVoucher.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = (action.payload as string) || 'Failed to allocate voucher';
      })

      // bulkAllocateVouchers
      .addCase(bulkAllocateVouchers.pending, (state) => {
        state.actionLoading = true;
        state.error = null;
        state.successMessage = null;
      })
      .addCase(bulkAllocateVouchers.fulfilled, (state) => {
        state.actionLoading = false;
        state.successMessage = 'Vouchers allocated to all employees successfully!';
      })
      .addCase(bulkAllocateVouchers.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = (action.payload as string) || 'Failed to bulk allocate vouchers';
      });
  },
});

export const { clearWalletError, clearWalletSuccess } = walletAdminSlice.actions;
export default walletAdminSlice.reducer;
