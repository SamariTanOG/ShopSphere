import type {
  CartItem,
  Order,
  OrderStatus,
  PaymentMethod,
  Product,
  ShippingAddress,
  ShippingMethod,
  User,
} from '../types';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL !== undefined
    ? import.meta.env.VITE_API_BASE_URL.replace(/\/+$/, '')
    : 'http://127.0.0.1:8000';

const TOKEN_STORAGE_KEY = 'shopsphere-token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let detail = `Request failed (${response.status})`;
    try {
      const errBody = await response.json();
      if (typeof errBody?.detail === 'string') {
        detail = errBody.detail;
      } else if (Array.isArray(errBody?.detail) && errBody.detail[0]?.msg) {
        detail = errBody.detail[0].msg;
      }
    } catch {
      // Ignore JSON parse error for non-JSON responses
    }
    throw new ApiError(response.status, detail);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

// ---------------- Data Mappers (API snake_case <-> FE camelCase) ----------------

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapProductFromApi(raw: any): Product {
  return {
    id: raw.id,
    name: raw.name,
    category: raw.category,
    price: Number(raw.price),
    originalPrice: raw.original_price != null ? Number(raw.original_price) : undefined,
    rating: Number(raw.rating ?? 5),
    reviewsCount: Number(raw.reviews_count ?? 0),
    image: raw.image,
    additionalImages: raw.additional_images ?? undefined,
    tag: raw.tag ?? undefined,
    inStock: Boolean(raw.in_stock),
    stockCount: raw.stock_count != null ? Number(raw.stock_count) : undefined,
    description: raw.description,
    features: raw.features ?? undefined,
    specs: raw.specs ?? undefined,
    colors: raw.colors ?? undefined,
  };
}

function mapProductToSnapshot(product: Product) {
  return {
    id: product.id,
    name: product.name,
    category: product.category,
    price: product.price,
    original_price: product.originalPrice ?? null,
    image: product.image,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapOrderFromApi(raw: any): Order {
  const addr = raw.shipping_address || {};
  return {
    id: raw.id,
    date: raw.date,
    status: raw.status as OrderStatus,
    trackingNumber: raw.tracking_number ?? undefined,
    carrier: raw.carrier ?? undefined,
    shippingAddress: {
      fullName: addr.full_name ?? '',
      email: addr.email ?? '',
      phone: addr.phone ?? '',
      street: addr.street ?? '',
      apartment: addr.apartment ?? '',
      city: addr.city ?? '',
      state: addr.state ?? '',
      zipCode: addr.zip_code ?? '',
      country: addr.country ?? 'United States',
    },
    shippingMethod: raw.shipping_method as ShippingMethod,
    paymentMethod: raw.payment_method as PaymentMethod,
    cardLast4: raw.card_last4 ?? undefined,
    paymentTransactionId: raw.payment_transaction_id ?? undefined,
    paymentStatus: raw.payment_status ?? undefined,
    subtotal: Number(raw.subtotal),
    shippingCost: Number(raw.shipping_cost),
    discount: Number(raw.discount),
    total: Number(raw.total),
    estimatedDelivery: raw.estimated_delivery,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    items: (raw.items || []).map((item: any) => ({
      product: mapProductFromApi({
        ...item.product,
        rating: 5,
        reviews_count: 0,
        in_stock: true,
        description: '',
      }),
      quantity: Number(item.quantity),
      selectedColor: item.selected_color ?? undefined,
    })),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapCartFromApi(raw: any): CartItem[] {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (raw.items || []).map((item: any) => ({
    product: mapProductFromApi({
      ...item.product,
      rating: 5,
      reviews_count: 0,
      in_stock: true,
      description: '',
    }),
    quantity: Number(item.quantity),
    selectedColor: item.selected_color ?? undefined,
  }));
}

// ---------------- API Endpoints ----------------

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export const api = {
  // Auth
  async signIn(email: string, password: string): Promise<AuthResponse> {
    const res = await request<AuthResponse>('/api/auth/signin', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setStoredToken(res.access_token);
    return res;
  },

  async signUp(name: string, email: string, password: string): Promise<AuthResponse> {
    const res = await request<AuthResponse>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
    setStoredToken(res.access_token);
    return res;
  },

  async socialAuth(provider: 'Google' | 'Apple' | 'GitHub'): Promise<AuthResponse> {
    const res = await request<AuthResponse>('/api/auth/social', {
      method: 'POST',
      body: JSON.stringify({ provider }),
    });
    setStoredToken(res.access_token);
    return res;
  },

  async forgotPassword(email: string): Promise<{ message: string; email: string }> {
    return request('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  async getMe(): Promise<User> {
    return request<User>('/api/auth/me');
  },

  // Catalog
  async getProducts(params?: { category?: string; search?: string; sortBy?: string }): Promise<Product[]> {
    const query = new URLSearchParams();
    if (params?.category) query.set('category', params.category);
    if (params?.search) query.set('search', params.search);
    if (params?.sortBy) query.set('sort_by', params.sortBy);
    const qs = query.toString();
    const raw = await request<unknown[]>(`/api/products${qs ? `?${qs}` : ''}`);
    return raw.map(mapProductFromApi);
  },

  async createProduct(payload: {
    name: string;
    category: string;
    price: number;
    stockCount: number;
    image: string;
    description: string;
  }): Promise<Product> {
    const raw = await request<unknown>('/api/products', {
      method: 'POST',
      body: JSON.stringify({
        name: payload.name,
        category: payload.category,
        price: payload.price,
        stock_count: payload.stockCount,
        image: payload.image,
        description: payload.description,
      }),
    });
    return mapProductFromApi(raw);
  },

  async updateProductStock(productId: string, stockCount: number): Promise<Product> {
    const raw = await request<unknown>(`/api/products/${productId}/stock`, {
      method: 'PATCH',
      body: JSON.stringify({ stock_count: stockCount }),
    });
    return mapProductFromApi(raw);
  },

  // Wishlist
  async getWishlist(): Promise<{ product_ids: string[]; products: Product[] }> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const raw = await request<any>('/api/wishlist');
    return {
      product_ids: raw.product_ids || [],
      products: (raw.products || []).map(mapProductFromApi),
    };
  },

  async toggleWishlist(productId: string): Promise<{ product_id: string; wishlisted: boolean; message: string }> {
    return request(`/api/wishlist/${productId}/toggle`, { method: 'POST' });
  },

  // Cart
  async getCart(): Promise<CartItem[]> {
    const raw = await request<unknown>('/api/cart');
    return mapCartFromApi(raw);
  },

  async addToCart(product: Product, quantity = 1, selectedColor?: string): Promise<CartItem[]> {
    const raw = await request<unknown>('/api/cart/items', {
      method: 'POST',
      body: JSON.stringify({
        product: mapProductToSnapshot(product),
        quantity,
        selected_color: selectedColor ?? null,
      }),
    });
    return mapCartFromApi(raw);
  },

  async updateCartItem(productId: string, quantity: number, selectedColor?: string): Promise<CartItem[]> {
    const raw = await request<unknown>(`/api/cart/items/${productId}`, {
      method: 'PATCH',
      body: JSON.stringify({
        quantity,
        selected_color: selectedColor ?? null,
      }),
    });
    return mapCartFromApi(raw);
  },

  async removeCartItem(productId: string): Promise<CartItem[]> {
    const raw = await request<unknown>(`/api/cart/items/${productId}`, {
      method: 'DELETE',
    });
    return mapCartFromApi(raw);
  },

  // Promo & Checkout
  async validatePromo(code: string): Promise<{ valid: boolean; code: string; discount_rate: number; message: string }> {
    return request('/api/orders/promo/validate', {
      method: 'POST',
      body: JSON.stringify({ code }),
    });
  },

  // Payment Gateway
  async createPaymentIntent(payload: {
    amount: number;
    currency?: string;
    paymentMethod: PaymentMethod;
    cardLast4?: string;
  }): Promise<{
    id: string;
    provider: string;
    provider_intent_id: string;
    client_secret: string;
    status: string;
    trace_id?: string;
  }> {
    return request('/api/payments/intents', {
      method: 'POST',
      body: JSON.stringify({
        amount: payload.amount,
        currency: payload.currency || 'USD',
        payment_method: payload.paymentMethod,
        card_last4: payload.cardLast4 ?? null,
      }),
    });
  },

  async confirmPayment(transactionId: string, cardLast4?: string): Promise<{
    id: string;
    status: string;
    provider: string;
    trace_id?: string;
  }> {
    return request(`/api/payments/${transactionId}/confirm`, {
      method: 'POST',
      body: JSON.stringify({ card_last4: cardLast4 ?? null }),
    });
  },

  async checkout(payload: {
    shippingAddress: ShippingAddress;
    shippingMethod: ShippingMethod;
    paymentMethod: PaymentMethod;
    cardLast4?: string;
    paymentTransactionId?: string;
    promoCode?: string;
    items: CartItem[];
  }): Promise<Order> {
    const raw = await request<unknown>('/api/orders/checkout', {
      method: 'POST',
      body: JSON.stringify({
        shipping_address: {
          full_name: payload.shippingAddress.fullName,
          email: payload.shippingAddress.email,
          phone: payload.shippingAddress.phone,
          street: payload.shippingAddress.street,
          apartment: payload.shippingAddress.apartment || '',
          city: payload.shippingAddress.city,
          state: payload.shippingAddress.state,
          zip_code: payload.shippingAddress.zipCode,
          country: payload.shippingAddress.country,
        },
        shipping_method: payload.shippingMethod,
        payment_method: payload.paymentMethod,
        card_last4: payload.cardLast4 ?? null,
        payment_transaction_id: payload.paymentTransactionId ?? null,
        promo_code: payload.promoCode || null,
        items: payload.items.map((item) => ({
          product: mapProductToSnapshot(item.product),
          quantity: item.quantity,
          selected_color: item.selectedColor ?? null,
        })),
      }),
    });
    return mapOrderFromApi(raw);
  },

  // Orders & Admin
  async getOrders(status?: string): Promise<Order[]> {
    const qs = status && status !== 'all' ? `?status=${encodeURIComponent(status)}` : '';
    const raw = await request<unknown[]>(`/api/orders${qs}`);
    return raw.map(mapOrderFromApi);
  },

  async getAdminOrders(): Promise<Order[]> {
    const raw = await request<unknown[]>('/api/admin/orders');
    return raw.map(mapOrderFromApi);
  },

  async updateOrderStatus(orderId: string, status: OrderStatus): Promise<Order> {
    const raw = await request<unknown>(`/api/admin/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    return mapOrderFromApi(raw);
  },
};
