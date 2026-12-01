import axiosClient from './axiosClient';

// ─── Schemas ─────────────────────────────────────────────────────────────────

export type ProductRequestStatus =
  | 'PENDING'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'COMPLETED';

export interface ProductRequestRead {
  id: number;
  vendor_id: number | null;
  requested_by: number;
  product_name: string;
  category: string | null;
  description: string | null;
  quantity: number | null;
  target_price: string | null;
  status: ProductRequestStatus;
  urgency: string | null;
  reference_images: string[];
  admin_notes: string | null;
  created_at: string;
  updated_at: string;
  [key: string]: unknown;
}

export interface ProductRequestStatusUpdate {
  status: ProductRequestStatus;
  admin_notes?: string | null;
}

export interface ListProductRequestsParams {
  status?: ProductRequestStatus;
  vendor_id?: number;
  page?: number;
  limit?: number;
}

// ─── API ─────────────────────────────────────────────────────────────────────

const productRequestsAdminApi = {
  /**
   * GET /api/v1/admin/product-requests/
   */
  listProductRequests: async (
    params?: ListProductRequestsParams,
  ): Promise<ProductRequestRead[]> => {
    const response = await axiosClient.get('/api/v1/admin/product-requests/', { params });
    return response.data.data || response.data.items || response.data;
  },

  /**
   * GET /api/v1/admin/product-requests/ (Meta for counts)
   */
  getProductRequestsMeta: async (): Promise<{ total_items: number }> => {
    const response = await axiosClient.get('/api/v1/admin/product-requests/', {
      params: { status: 'PENDING', limit: 1 },
    });
    return { total_items: response.data.total_items || 0 };
  },

  /**
   * PATCH /api/v1/admin/product-requests/{request_id}/status
   */
  updateRequestStatus: async (
    requestId: number,
    data: ProductRequestStatusUpdate,
  ): Promise<ProductRequestRead> => {
    const response = await axiosClient.patch(
      `/api/v1/admin/product-requests/${requestId}/status`,
      data,
    );
    return response.data;
  },
};

export default productRequestsAdminApi;
