import axiosClient from './axiosClient';
import { openRazorpay } from '@/lib/razorpay';

export interface ShippingAddressInput {
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  country?: string;
}

export type PaymentMethod = 'RAZORPAY' | 'WALLET';

export interface PaymentInitiation {
  order_id: number;
  order_number: string;
  payment_method: PaymentMethod;
  amount: number;
  status: string; // "created" (Razorpay) | "ready_to_confirm" (wallet)
  razorpay_order_id?: string | null;
  razorpay_key?: string | null;
}

/** Turns an API error into a sentence a shopper can act on. */
export function checkoutErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  const e = error as { response?: { status?: number; data?: { detail?: unknown; message?: string } }; code?: string; message?: string };
  const status = e?.response?.status;
  const detail = e?.response?.data?.detail;
  if (e?.code === 'ECONNABORTED' || e?.message === 'Network Error') {
    return "Couldn't reach the server. Check your connection and try again.";
  }
  if (status === 429) return 'Too many attempts. Please wait a minute and try again.';
  if (typeof detail === 'string' && detail) return detail;
  if (Array.isArray(detail) && detail[0]?.msg) return String(detail[0].msg);
  return e?.response?.data?.message || fallback;
}

export const checkoutApi = {
  /** Turns the server cart into an order and starts payment. */
  start: async (address: ShippingAddressInput, paymentMethod: PaymentMethod): Promise<PaymentInitiation> => {
    const res = await axiosClient.post('/api/v1/customer/checkout', {
      shipping_address: { country: 'India', ...address, line2: address.line2 || null },
      payment_method: paymentMethod,
    });
    return res.data?.data || res.data;
  },

  /** New payment attempt for an order whose payment failed or was abandoned. */
  retry: async (orderId: number): Promise<PaymentInitiation> => {
    const res = await axiosClient.post(`/api/v1/customer/checkout/retry/${orderId}`);
    return res.data?.data || res.data;
  },

  confirm: async (
    orderId: number,
    payment?: { razorpayPaymentId: string; razorpaySignature: string }
  ) => {
    const res = await axiosClient.post(`/api/v1/customer/checkout/${orderId}/confirm-payment`, {
      order_id: orderId,
      razorpay_payment_id: payment?.razorpayPaymentId ?? null,
      razorpay_signature: payment?.razorpaySignature ?? null,
    });
    return res.data?.data || res.data;
  },
};

export type PaymentResult =
  | { status: 'paid'; orderId: number; orderNumber: string }
  | { status: 'pending'; orderId: number; orderNumber: string; message: string }
  | { status: 'failed'; orderId: number; orderNumber: string; message: string };

/**
 * Completes payment for an initiated order: opens Razorpay (or confirms a
 * wallet order), then has the server verify it. Never throws.
 */
export async function completePayment(
  init: PaymentInitiation,
  prefill?: { name?: string; email?: string; contact?: string }
): Promise<PaymentResult> {
  const base = { orderId: init.order_id, orderNumber: init.order_number };
  try {
    if (init.payment_method === 'WALLET') {
      await checkoutApi.confirm(init.order_id);
      return { status: 'paid', ...base };
    }
    if (!init.razorpay_order_id || !init.razorpay_key) {
      return { status: 'failed', ...base, message: 'Online payment is not available right now.' };
    }
    const outcome = await openRazorpay({
      key: init.razorpay_key,
      razorpayOrderId: init.razorpay_order_id,
      orderNumber: init.order_number,
      prefill,
    });
    if (outcome.status === 'dismissed') {
      return {
        status: 'pending',
        ...base,
        message: 'Payment not completed. Your order is saved; you can pay from My Orders.',
      };
    }
    if (outcome.status === 'failed') {
      return { status: 'failed', ...base, message: `${outcome.message} You can retry from My Orders.` };
    }
    await checkoutApi.confirm(init.order_id, {
      razorpayPaymentId: outcome.paymentId,
      razorpaySignature: outcome.signature,
    });
    return { status: 'paid', ...base };
  } catch (error) {
    return {
      status: 'failed',
      ...base,
      message: checkoutErrorMessage(
        error,
        'We could not confirm the payment. If money was deducted, it will reflect on the order shortly.'
      ),
    };
  }
}
