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
  name: string;
  image: string;
  qty: number;
  price: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  date: string; // "15/01/2024" format
  status: 'Delivered' | 'Out for Delivery' | 'Processing';
  total: number;
  items: OrderItem[];
  deliveryAddress: string;
}