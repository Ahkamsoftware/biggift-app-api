import axiosClient from './axiosClient';

export type ProductRequestStatus = 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'COMPLETED' | 'CLARIFICATION_NEEDED';

export interface ProductRequestCreate {
  product_name: string;
  description: string;
  category_id?: number | null;
  expected_price?: number | null;
  reference_images?: string[] | null;
}

export interface ProductRequestResponse {
  id: number;
  vendor_id: number;
  requester_id: number;
  requester_name: string | null;
  product_name: string;
  description: string;
  category_id: number | null;
  expected_price: number | null;
  reference_images: string[] | null;
  status: ProductRequestStatus;
  admin_comments: string | null;
  created_product_id: number | null;
  created_at: string;
  updated_at: string;
  reviewed_at: string | null;
  reviewed_by_id: number | null;
}

export interface ListMyRequestsParams {
  page?: number;
  limit?: number;
}

export interface PaginatedProductRequests {
  data: ProductRequestResponse[];
  meta: {
    page: number;
    page_size: number;
    total: number;
    total_pages: number;
  };
}

export const vendorProductRequestsApi = {
  /**
   * POST /api/v1/vendor/product-requests/
   * Submit a new product request.
   */
  createRequest: async (data: ProductRequestCreate): Promise<ProductRequestResponse> => {
    const response = await axiosClient.post('/api/v1/vendor/product-requests/', data);
    return response.data.data || response.data;
  },

  /**
   * GET /api/v1/vendor/product-requests/
   * List my product requests.
   */
  listMyRequests: async (params?: ListMyRequestsParams): Promise<PaginatedProductRequests> => {
    const response = await axiosClient.get('/api/v1/vendor/product-requests/', { params });
    // In openapi, GET /api/v1/vendor/product-requests/ returns PaginatedResponse,
    // where actual response has data and meta
    return response.data;
  },

  /**
   * GET /api/v1/vendor/product-requests/{request_id}
   * Get my product request details.
   */
  getRequestDetails: async (requestId: number): Promise<ProductRequestResponse> => {
    const response = await axiosClient.get(`/api/v1/vendor/product-requests/${requestId}`);
    return response.data.data || response.data;
  },
};

export default vendorProductRequestsApi;
