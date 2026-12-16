import axiosClient from './axiosClient';

// ─── Schemas ─────────────────────────────────────────────────────────────────

export interface WalletTransaction {
  id: number;
  transaction_ref: string;
  employee_id: number | null;
  vendor_id: number | null;
  amount: string;
  transaction_type: string;
  status: string;
  description: string | null;
  created_at: string;
  updated_at: string;
  [key: string]: unknown;
}

export interface WalletBalance {
  balance: string;
  currency: string;
  [key: string]: unknown;
}

export interface TrackerMetrics {
  total_issued: number | string;
  total_redeemed: number | string;
  remaining: number | string;
  active_employees: number;
  [key: string]: unknown;
}

export interface GenerateVouchersPayload {
  vendor_id?: number;
  employee_ids?: number[];
  amount_per_employee: number;
  description?: string;
  [key: string]: unknown;
}

export interface AllocateVoucherPayload {
  employee_id: number;
  amount: number;
  description?: string;
  [key: string]: unknown;
}

/** Matches the backend's BulkEmployeeAllocationRequest: one amount for every listed employee. */
export interface BulkAllocatePayload {
  employee_user_ids: number[];
  amount_per_employee: number;
  campaign_id?: string;
  notes?: string;
}

export interface VendorBalance {
  vendor_id: number;
  balance: number;
  currency: string;
  status: string;
}

export interface TopUpInitiateResponse {
  razorpay_order_id: string;
  razorpay_key: string | null;
  amount: number | string;
  currency: string;
  receipt: string;
}

export interface TopUpSplitResult {
  employee_id: number | null;
  user_id?: number | null;
  amount: number;
  status: 'success' | 'failed';
  error?: string;
}

export interface TopUpConfirmPayload {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
  /** Distribute the purchased points right away; user_id is the employee's user id. */
  employee_splits?: { user_id: number; amount: number }[];
}

export interface TopUpConfirmResponse {
  transaction_id?: string;
  new_balance?: number | string;
  splits?: TopUpSplitResult[];
  vendor_final_balance?: number | string;
  [key: string]: unknown;
}

export interface ListTransactionsParams {
  start_date?: string;
  end_date?: string;
  limit?: number;
  offset?: number;
}

// ─── API ─────────────────────────────────────────────────────────────────────

const walletAdminApi = {
  /**
   * GET /api/v1/vendor/wallet/transactions
   */
  getTransactions: async (
    params?: ListTransactionsParams,
  ): Promise<WalletTransaction[]> => {
    const response = await axiosClient.get('/api/v1/vendor/wallet/transactions', {
      params,
    });
    // The API returns { transactions: [...], count } with ledger field names;
    // the screens expect a WalletTransaction[].
    const rows: Record<string, unknown>[] = Array.isArray(response.data)
      ? response.data
      : response.data?.transactions ?? [];
    return rows.map((t) => ({
      ...t,
      id: Number(t.id),
      transaction_ref: String(t.transaction_ref ?? t.transaction_id ?? ''),
      employee_id: (t.employee_id as number | null) ?? null,
      vendor_id: (t.vendor_id as number | null) ?? null,
      amount: String(t.amount ?? '0'),
      transaction_type: String(t.transaction_type ?? t.type ?? ''),
      status: String(t.status ?? 'completed'),
      description: (t.description ?? t.reason ?? t.reference ?? null) as string | null,
      created_at: String(t.created_at ?? ''),
      updated_at: String(t.updated_at ?? t.created_at ?? ''),
    }));
  },

  /**
   * GET /api/v1/vendor/wallet/balance
   */
  getBalance: async (): Promise<WalletBalance> => {
    const response = await axiosClient.get('/api/v1/vendor/wallet/balance');
    return response.data;
  },

  /**
   * GET /api/v1/vendor/wallet/tracker/metrics
   */
  getTrackerMetrics: async (): Promise<TrackerMetrics> => {
    const response = await axiosClient.get('/api/v1/vendor/wallet/tracker/metrics');
    return response.data;
  },

  /**
   * POST /api/v1/vendor/wallet/vouchers/generate
   */
  generateVouchers: async (
    payload: GenerateVouchersPayload,
  ): Promise<unknown> => {
    const response = await axiosClient.post('/api/v1/vendor/wallet/vouchers/generate', payload);
    return response.data;
  },

  /**
   * POST /api/v1/vendor/wallet/vendor/allocate
   * Allocate voucher points to a single employee.
   */
  allocateToEmployee: async (payload: AllocateVoucherPayload): Promise<unknown> => {
    const response = await axiosClient.post('/api/v1/vendor/wallet/vendor/allocate', payload);
    return response.data;
  },

  /**
   * POST /api/v1/vendor/wallet/vendor/bulk-allocate
   * Allocate voucher points to multiple employees.
   */
  bulkAllocate: async (payload: BulkAllocatePayload): Promise<unknown> => {
    const response = await axiosClient.post('/api/v1/vendor/wallet/vendor/bulk-allocate', payload);
    return response.data;
  },

  /** GET /api/v1/vendor/wallet/vendor/balance: the organisation's (client admin's) wallet. */
  getVendorBalance: async (): Promise<VendorBalance> => {
    const response = await axiosClient.get('/api/v1/vendor/wallet/vendor/balance');
    return { ...response.data, balance: Number(response.data?.balance ?? 0) };
  },

  /** POST /api/v1/vendor/wallet/top-up/initiate: creates a Razorpay order for the amount. */
  initiateTopUp: async (amount: number, metadata?: Record<string, unknown>): Promise<TopUpInitiateResponse> => {
    const response = await axiosClient.post('/api/v1/vendor/wallet/top-up/initiate', { amount, metadata });
    return response.data;
  },

  /** POST /api/v1/vendor/wallet/top-up/confirm: verifies the payment, credits the wallet, runs splits. */
  confirmTopUp: async (payload: TopUpConfirmPayload): Promise<TopUpConfirmResponse> => {
    const response = await axiosClient.post('/api/v1/vendor/wallet/top-up/confirm', payload);
    return response.data;
  },
};

export default walletAdminApi;
