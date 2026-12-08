import axiosClient from './axiosClient';
import { Order, OrderTone } from '../types/Profile';

const formatDate = (dateStr: string): string => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  return `${day}/${month}/${d.getFullYear()}`;
};

/** Backend OrderStatus → label shown to shoppers. */
const STATUS: Record<string, { label: string; tone: OrderTone }> = {
  DRAFT: { label: 'Draft', tone: 'neutral' },
  PENDING_PAYMENT: { label: 'Payment pending', tone: 'warning' },
  PAYMENT_FAILED: { label: 'Payment failed', tone: 'danger' },
  PAYMENT_CONFIRMED: { label: 'Confirmed', tone: 'info' },
  CUSTOMIZATION_PENDING_APPROVAL: { label: 'Design under review', tone: 'warning' },
  CUSTOMIZATION_REJECTED: { label: 'Design needs changes', tone: 'danger' },
  PROCESSING: { label: 'Processing', tone: 'info' },
  IN_PRODUCTION: { label: 'In production', tone: 'info' },
  QUALITY_CHECK: { label: 'Quality check', tone: 'info' },
  SHIPPED: { label: 'Shipped', tone: 'info' },
  OUT_FOR_DELIVERY: { label: 'Out for delivery', tone: 'info' },
  DELIVERED: { label: 'Delivered', tone: 'success' },
  COMPLETED: { label: 'Completed', tone: 'success' },
  RETURN_REQUESTED: { label: 'Return requested', tone: 'warning' },
  RETURN_APPROVED: { label: 'Return approved', tone: 'info' },
  RETURN_RECEIVED: { label: 'Return received', tone: 'info' },
  RETURN_INSPECTED: { label: 'Return inspected', tone: 'info' },
  RETURN_REJECTED: { label: 'Return rejected', tone: 'danger' },
  CANCELLED: { label: 'Cancelled', tone: 'neutral' },
  REFUNDED: { label: 'Refunded', tone: 'neutral' },
};

const UNPAID = new Set(['PENDING_PAYMENT', 'PAYMENT_FAILED']);
// Mirrors the server: customers can cancel until processing starts.
const CANCELLABLE = new Set(['PENDING_PAYMENT', 'PAYMENT_FAILED', 'PAYMENT_CONFIRMED', 'CUSTOMIZATION_PENDING_APPROVAL', 'CUSTOMIZATION_REJECTED']);
const NO_INVOICE = new Set(['DRAFT', 'PENDING_PAYMENT', 'PAYMENT_FAILED', 'CANCELLED']);

const titleCase = (code: string) =>
  code.toLowerCase().replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

export const mapOrder = (order: any): Order => {
  const code = String(order.status || '').toUpperCase();
  const known = STATUS[code] ?? { label: titleCase(code || 'Unknown'), tone: 'neutral' as OrderTone };
  const paymentMethod = String(order.payment_method || '').toUpperCase();
  const addressParts = [
    order.shipping_address_line1,
    order.shipping_address_line2,
    order.shipping_city,
    order.shipping_state,
    order.shipping_pincode,
  ].filter(Boolean);

  return {
    id: String(order.id),
    orderNumber: order.order_number,
    date: formatDate(order.created_at),
    statusCode: code,
    status: known.label,
    tone: known.tone,
    paymentMethod,
    total: Number(order.total_amount || 0),
    deliveryAddress: addressParts.join(', ') || 'N/A',
    items: (order.items || []).map((item: any) => ({
      productId: item.product_id,
      name: item.product_name,
      image: item.product_thumbnail_url || '/placeholder.svg',
      qty: item.quantity,
      price: Number(item.unit_price || 0),
    })),
    canPay: UNPAID.has(code) && paymentMethod !== 'WALLET',
    canCancel: CANCELLABLE.has(code),
    canDownloadInvoice: !NO_INVOICE.has(code),
  };
};

export const ordersApi = {
  getOrders: async (): Promise<Order[]> => {
    const response = await axiosClient.get('/api/v1/customer/orders/me', { params: { page_size: 50 } });
    const raw = response.data;
    const list = raw?.data || raw?.items || [];
    return list.map(mapOrder);
  },

  getOrder: async (orderId: string): Promise<Order> => {
    const response = await axiosClient.get(`/api/v1/customer/orders/${orderId}`);
    return mapOrder(response.data?.data || response.data);
  },

  cancel: async (orderId: string, reason: string): Promise<Order> => {
    const response = await axiosClient.post(`/api/v1/customer/orders/${orderId}/cancel`, { reason });
    return mapOrder(response.data?.data || response.data);
  },

  /** Downloads the PDF invoice through the authenticated client. */
  downloadInvoice: async (order: Pick<Order, 'id' | 'orderNumber'>): Promise<void> => {
    const response = await axiosClient.get(`/api/v1/customer/orders/${order.id}/invoice`, {
      responseType: 'blob',
      timeout: 30000,
    });
    const url = URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `invoice-${order.orderNumber}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  },
};
