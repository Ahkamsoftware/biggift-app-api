import axiosClient from './axiosClient';
import { OrderStatus } from './ordersAdminApi';

export interface OrderItemRead {
  id: number;
  product_id: number;
  product_name: string;
  quantity: number;
  unit_price: string;
  total_price: string;
  product_thumbnail_url?: string | null;
  [key: string]: unknown;
}

export interface VendorOrderResponse {
  id: number;
  order_number: string;
  user_id: number;
  vendor_id: number | null;
  status: OrderStatus;
  payment_method: string;
  payment_status: string;
  subtotal_amount: string;
  tax_amount: string;
  shipping_amount: string;
  discount_amount: string;
  total_amount: string;
  formatted_subtotal: string;
  formatted_tax: string;
  formatted_shipping: string;
  formatted_discount: string;
  formatted_total: string;
  has_customization: boolean;
  delivery_status: string;
  expected_delivery_date: string | null;
  actual_delivery_date: string | null;
  completed_at: string | null;
  shipping_address_line1: string;
  shipping_address_line2: string | null;
  shipping_city: string;
  shipping_state: string;
  shipping_pincode: string;
  shipping_country: string;
  shipping_phone: string;
  created_at: string;
  updated_at: string;
  items: OrderItemRead[] | null;
  employee_name: string | null;
  employee_department: string | null;
  employee_id_number: string | null;
}

export interface PaginationMeta {
  page: number;
  page_size: number;
  total: number;
  total_pages: number;
}

export interface PaginatedVendorOrders {
  data: VendorOrderResponse[];
  meta: PaginationMeta;
}

export interface ListVendorOrdersParams {
  status?: OrderStatus;
  delivery_status?: string;
  payment_status?: string;
  page?: number;
  page_size?: number;
  search?: string;
  sort_by?: string;
  sort_order?: 'asc' | 'desc';
}

export const vendorOrdersApi = {
  /**
   * GET /api/v1/vendor/orders
   * Retrieve paginated list of orders for the current vendor with employee details.
   */
  listOrders: async (params?: ListVendorOrdersParams): Promise<PaginatedVendorOrders> => {
    const response = await axiosClient.get('/api/v1/vendor/orders', { params });
    return response.data;
  },

  /**
   * GET /api/v1/vendor/orders/{order_id}
   * Get single vendor order details.
   */
  getOrder: async (orderId: number): Promise<VendorOrderResponse> => {
    const response = await axiosClient.get(`/api/v1/vendor/orders/${orderId}`);
    return response.data.data || response.data;
  },
};

export default vendorOrdersApi;
