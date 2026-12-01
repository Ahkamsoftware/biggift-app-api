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

export interface BulkAllocatePayload {
  allocations: { employee_id: number; amount: number }[];
  description?: string;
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
    return response.data;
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
};

export default walletAdminApi;
