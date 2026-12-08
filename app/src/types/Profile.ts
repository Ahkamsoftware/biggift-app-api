export interface UserProfile {
  id: number;
  name: string;
  email: string;
  phone: string;
  company: string;
  designation: string;
  avatar: string;
  orders: number;
  favorites: number;
  /** Employee accounts only (set by the company admin, read-only for the employee). */
  employeeId?: string;
  department?: string;
  workLocation?: string;
  walletBalance?: number;
}

export interface Address {
  id: number;
  type: 'Office' | 'Home';
  name: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  isDefault: boolean;
}

export interface FavoriteProduct {
  id: number;
  name: string;
  price: number;
  originalPrice: number;
  image: string;
  category: string;
  rating: number;
  inStock: boolean;
}

export interface OrderItem {
  productId?: number;
  name: string;
  image: string;
  qty: number;
  price: number;
}

/** Colour family for the status badge. */
export type OrderTone = 'success' | 'info' | 'warning' | 'danger' | 'neutral';

export interface Order {
  id: string;
  orderNumber: string;
  date: string; // "15/01/2024" format
  /** Backend status code, e.g. PENDING_PAYMENT. */
  statusCode: string;
  /** Human label for statusCode, e.g. "Payment pending". */
  status: string;
  tone: OrderTone;
  paymentMethod: string;
  total: number;
  items: OrderItem[];
  deliveryAddress: string;
  /** Unpaid online order: offer "Complete payment". */
  canPay: boolean;
  /** Before processing starts: offer "Cancel". */
  canCancel: boolean;
  /** Paid at some point: offer the invoice. */
  canDownloadInvoice: boolean;
}