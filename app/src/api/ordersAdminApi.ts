import axiosClient from './axiosClient';

// ─── Schemas ─────────────────────────────────────────────────────────────────

export type OrderStatus =
  | 'DRAFT'
  | 'PENDING_PAYMENT'
  | 'PAYMENT_FAILED'
  | 'PAYMENT_CONFIRMED'
  | 'CUSTOMIZATION_PENDING_APPROVAL'
  | 'CUSTOMIZATION_REJECTED'
  | 'PROCESSING'
  | 'IN_PRODUCTION'
  | 'QUALITY_CHECK'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'COMPLETED'
  | 'RETURN_REQUESTED'
  | 'RETURN_APPROVED'
  | 'RETURN_RECEIVED'
  | 'RETURN_INSPECTED'
  | 'RETURN_REJECTED'
  | 'CANCELLED'
  | 'REFUNDED';

export interface OrderRead {
  id: number;
  order_number: string;
  user_id: number;
  vendor_id: number | null;
  status: OrderStatus;
  payment_method: string;
  payment_status: string;
  currency: string;
  subtotal_amount: string;
  tax_amount: string;
  shipping_amount: string;
  discount_amount: string;
  total_amount: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
  [key: string]: unknown;
}

export interface PaginationMeta {
  page: number;
  page_size: number;
  total: number;
  total_pages: number;
}

export interface PaginatedOrders {
  data: OrderRead[];
  meta: PaginationMeta;
}

export interface ListOrdersParams {
  status_filter?: OrderStatus;
  page?: number;
  page_size?: number;
  search?: string;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
}

// ─── API ─────────────────────────────────────────────────────────────────────

const ordersAdminApi = {
  /**
   * GET /api/v1/admin/orders
   * List all orders with optional filters.
   */
  listOrders: async (params?: ListOrdersParams): Promise<PaginatedOrders> => {
    const response = await axiosClient.get('/api/v1/admin/orders', { params });
    return response.data;
  },

  /**
   * POST /api/v1/admin/orders/{order_id}/cancel
   */
  cancelOrder: async (orderId: number, reason: string): Promise<OrderRead> => {
    const response = await axiosClient.post(
      `/api/v1/admin/orders/${orderId}/cancel`,
      null,
      { params: { reason } },
    );
    return response.data;
  },

  /**
   * POST /api/v1/admin/orders/{order_id}/mark-shipped
   */
  markShipped: async (
    orderId: number,
    courierName: string,
    trackingNumber: string,
    trackingUrl?: string,
  ): Promise<OrderRead> => {
    const response = await axiosClient.post(
      `/api/v1/admin/orders/${orderId}/mark-shipped`,
      null,
      { params: { courier_name: courierName, tracking_number: trackingNumber, tracking_url: trackingUrl } },
    );
    return response.data;
  },

  /**
   * POST /api/v1/admin/orders/{order_id}/mark-delivered
   */
  markDelivered: async (orderId: number, deliveryNotes?: string): Promise<OrderRead> => {
    const response = await axiosClient.post(
      `/api/v1/admin/orders/${orderId}/mark-delivered`,
      null,
      { params: { delivery_notes: deliveryNotes } },
    );
    return response.data;
  },

  /**
   * POST /api/v1/admin/orders/{order_id}/complete
   */
  completeOrder: async (orderId: number): Promise<OrderRead> => {
    const response = await axiosClient.post(`/api/v1/admin/orders/${orderId}/complete`);
    return response.data;
  },
};

export default ordersAdminApi;
