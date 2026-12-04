export type Theme = 'light' | 'dark';

export type AppPage =
  | 'landing'
  | 'auth'
  | 'wishlist'
  | 'checkout'
  | 'product-detail'
  | 'order-success'
  | 'orders'
  | 'order-detail'
  | 'admin';

export type AuthMode = 'signin' | 'signup';

export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role: 'admin' | 'customer';
}

export interface ProductColor {
  name: string;
  hex: string;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  originalPrice?: number;
  rating: number;
  reviewsCount: number;
  image: string;
  additionalImages?: string[];
  tag?: string;
  inStock: boolean;
  stockCount?: number;
  description: string;
  features?: string[];
  specs?: Record<string, string>;
  colors?: ProductColor[];
}

export interface CartItem {
  product: Product;
  quantity: number;
  selectedColor?: string;
}

export interface ShippingAddress {
  fullName: string;
  email: string;
  phone: string;
  street: string;
  apartment?: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
}

export type ShippingMethod = 'standard' | 'express' | 'overnight';

export type PaymentMethod = 'credit_card' | 'paypal' | 'apple_pay' | 'upi';

export type OrderStatus = 'processing' | 'shipped' | 'delivered' | 'cancelled';

export interface Order {
  id: string;
  date: string;
  status: OrderStatus;
  items: CartItem[];
  shippingAddress: ShippingAddress;
  shippingMethod: ShippingMethod;
  paymentMethod: PaymentMethod;
  cardLast4?: string;
  paymentTransactionId?: string;
  paymentStatus?: string;
  subtotal: number;
  shippingCost: number;
  discount: number;
  total: number;
  estimatedDelivery: string;
  trackingNumber?: string;
  carrier?: string;
}
