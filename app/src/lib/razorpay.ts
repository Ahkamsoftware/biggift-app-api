/**
 * Loads Razorpay Checkout on demand and wraps it in a promise.
 * https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/
 */

const SCRIPT_SRC = "https://checkout.razorpay.com/v1/checkout.js";

interface RazorpaySuccess {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayFailure {
  error?: { description?: string; reason?: string };
}

interface RazorpayInstance {
  open(): void;
  on(event: "payment.failed", cb: (res: RazorpayFailure) => void): void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

let loading: Promise<void> | null = null;

export function loadRazorpay(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("No window"));
  if (window.Razorpay) return Promise.resolve();
  if (loading) return loading;
  loading = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = () => (window.Razorpay ? resolve() : reject(new Error("Razorpay unavailable")));
    script.onerror = () => {
      script.remove();
      reject(new Error("Couldn't load the payment window. Check your connection and try again."));
    };
    document.body.appendChild(script);
  }).catch((err) => {
    loading = null; // allow a retry
    throw err;
  });
  return loading;
}

export type RazorpayOutcome =
  | { status: "paid"; paymentId: string; razorpayOrderId: string; signature: string }
  | { status: "dismissed" }
  | { status: "failed"; message: string };

export async function openRazorpay(options: {
  key: string;
  razorpayOrderId: string;
  orderNumber: string;
  /** Line shown in the Razorpay window; defaults to "Order <orderNumber>". */
  description?: string;
  prefill?: { name?: string; email?: string; contact?: string };
}): Promise<RazorpayOutcome> {
  await loadRazorpay();
  return new Promise<RazorpayOutcome>((resolve) => {
    let settled = false;
    const finish = (o: RazorpayOutcome) => {
      if (!settled) {
        settled = true;
        resolve(o);
      }
    };
    let lastError: string | null = null;
    const rzp = new window.Razorpay!({
      key: options.key,
      order_id: options.razorpayOrderId, // amount and currency come from the order
      name: "BIG GIFT",
      description: options.description ?? `Order ${options.orderNumber}`,
      prefill: options.prefill,
      theme: { color: "#E11D48" },
      handler: (res: RazorpaySuccess) =>
        finish({
          status: "paid",
          paymentId: res.razorpay_payment_id,
          razorpayOrderId: res.razorpay_order_id,
          signature: res.razorpay_signature,
        }),
      // Closing the window ends the attempt. If a try failed first, report that.
      modal: {
        ondismiss: () => finish(lastError ? { status: "failed", message: lastError } : { status: "dismissed" }),
      },
    });
    // Razorpay keeps its window open after a failed try so the user can use
    // another method; remember the error but wait for success or dismissal.
    rzp.on("payment.failed", (res) => {
      lastError = res.error?.description || "The payment didn't go through.";
    });
    rzp.open();
  });
}
