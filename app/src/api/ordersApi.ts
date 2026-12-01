import axiosClient from './axiosClient';
import { Order } from '../types/Profile';

const formatDate = (dateStr: string): string => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
};

const mapStatus = (status: string): 'Delivered' | 'Out for Delivery' | 'Processing' => {
  const norm = String(status).toUpperCase();
  if (norm === 'DELIVERED') return 'Delivered';
  if (norm === 'OUT_FOR_DELIVERY') return 'Out for Delivery';
  return 'Processing';
};

export const ordersApi = {
  getOrders: async (): Promise<Order[]> => {
    try {
      const response = await axiosClient.get('/api/v1/customer/orders/me');
      // Extract paginated array data (which is in .data or directly returned depending on PaginatedResponse schema)
      const rawResponse = response.data;
      const orderList = rawResponse.data || rawResponse.items || [];
      return orderList.map((order: any) => {
        const addressParts = [
          order.shipping_address_line1,
          order.shipping_address_line2,
          order.shipping_city,
          order.shipping_state,
          order.shipping_pincode
        ].filter(Boolean);

        return {
          id: String(order.id),
          orderNumber: order.order_number,
          date: formatDate(order.created_at),
          status: mapStatus(order.delivery_status || order.status),
          total: Number(order.total_amount || 0),
          deliveryAddress: addressParts.join(', ') || 'N/A',
          items: (order.items || []).map((item: any) => ({
            name: item.product_name,
            image: item.product_thumbnail_url || 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600',
            qty: item.quantity,
            price: Number(item.unit_price || 0)
          }))
        };
      });
    } catch (error) {
      console.error('Failed to get orders:', error);
      throw error;
    }
  },
  
  reorder: async (orderId: string): Promise<void> => {
    try {
      // In a real app this would call checkout retry or similar.
      // E.g. POST /api/v1/customer/checkout/retry/{order_id}
      await axiosClient.post(`/api/v1/customer/checkout/retry/${orderId}`);
    } catch (error) {
      console.error('Failed to reorder:', error);
      throw error;
    }
  },
};