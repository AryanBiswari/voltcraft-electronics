import type { CustomerUser, OtpPurpose, SendOtpResponse } from '../types/auth';
import type {
  CheckoutPayload,
  CheckoutResponse,
  DeliveryConfig,
  TrackedOrder,
  VerifyPaymentResponse,
} from '../types/order';
import type { CategorySummary, Product, ProductsListResponse } from '../types/product';
import type { ServiceBookingPayload, ServiceTicket } from '../types/service';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api').replace(
  /\/$/,
  ''
);

export class ApiError extends Error {
  public readonly status: number;
  public readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  const payload = await res.json().catch(() => null);

  if (!res.ok) {
    const message = payload?.error?.message || `Request failed (${res.status})`;
    throw new ApiError(message, res.status, payload?.error?.code);
  }

  return payload as T;
}

export interface ProductQueryParams {
  category?: string;
  search?: string;
  inStock?: boolean;
  featured?: boolean;
  sort?: 'featured' | 'price_asc' | 'price_desc' | 'newest' | 'name_asc';
  page?: number;
  limit?: number;
}

export async function fetchProducts(params: ProductQueryParams = {}): Promise<ProductsListResponse> {
  const qs = new URLSearchParams();
  if (params.category && params.category !== 'All') qs.set('category', params.category);
  if (params.search?.trim()) qs.set('search', params.search.trim());
  if (params.inStock) qs.set('inStock', 'true');
  if (params.featured) qs.set('featured', 'true');
  if (params.sort) qs.set('sort', params.sort);
  if (params.page) qs.set('page', String(params.page));
  if (params.limit) qs.set('limit', String(params.limit));

  const query = qs.toString();
  return request<ProductsListResponse>(`/products${query ? `?${query}` : ''}`);
}

export async function fetchProductBySlug(slug: string): Promise<Product> {
  const res = await request<{ success: true; data: Product }>(`/products/${encodeURIComponent(slug)}`);
  return res.data;
}

export async function fetchCategories(): Promise<CategorySummary[]> {
  const res = await request<{ success: true; data: CategorySummary[] }>('/products/categories');
  return res.data;
}

// ============================================================
// Customer Auth (Mobile + Password + OTP)
// ============================================================

export async function apiSendOtp(phone: string, purpose: OtpPurpose): Promise<SendOtpResponse> {
  return request<SendOtpResponse>('/auth/send-otp', {
    method: 'POST',
    body: JSON.stringify({ phone, purpose }),
  });
}

export async function apiRegister(payload: {
  name: string;
  phone: string;
  email?: string;
  password: string;
  otp?: string;
}): Promise<CustomerUser> {
  const res = await request<{ success: true; data: CustomerUser }>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function apiLogin(phone: string, password: string): Promise<CustomerUser> {
  const res = await request<{ success: true; data: CustomerUser }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ phone, password }),
  });
  return res.data;
}

export async function apiResetPassword(payload: {
  phone: string;
  otp: string;
  newPassword: string;
}): Promise<{ message: string }> {
  const res = await request<{ success: true; message: string }>('/auth/forgot-password/reset', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return { message: res.message };
}

export async function apiLogout(): Promise<void> {
  await request<{ success: true }>('/auth/logout', {
    method: 'POST',
  });
}

export async function apiGetMe(): Promise<CustomerUser> {
  const res = await request<{ success: true; data: CustomerUser }>('/auth/me');
  return res.data;
}

// ============================================================
// Online Service / Repair Booking & Tracking
// ============================================================

export async function apiBookRepair(payload: ServiceBookingPayload): Promise<ServiceTicket> {
  const res = await request<{ success: true; data: ServiceTicket }>('/services/book', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function apiGetMyRepairs(): Promise<ServiceTicket[]> {
  const res = await request<{ success: true; data: ServiceTicket[] }>('/services/my-tickets');
  return res.data;
}

export async function apiTrackRepair(ticketCode: string, phone: string): Promise<ServiceTicket> {
  const qs = new URLSearchParams({
    ticketCode: ticketCode.trim().toUpperCase(),
    phone: phone.replace(/\D/g, ''),
  });
  const res = await request<{ success: true; data: ServiceTicket }>(
    `/services/track?${qs.toString()}`
  );
  return res.data;
}

// ============================================================
// Home Delivery Checkout, Razorpay UPI Verification & Order Tracking
// ============================================================

export async function apiGetDeliveryConfig(): Promise<DeliveryConfig> {
  const res = await request<{ success: true; data: DeliveryConfig }>('/orders/delivery-config');
  return res.data;
}

export async function apiCheckout(payload: CheckoutPayload): Promise<CheckoutResponse> {
  const res = await request<{ success: true; data: CheckoutResponse }>('/orders/checkout', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function apiVerifyRazorpayPayment(payload: {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}): Promise<VerifyPaymentResponse> {
  const res = await request<{ success: true; data: VerifyPaymentResponse }>(
    '/payments/razorpay/verify',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
  return res.data;
}

export async function apiMockRazorpayCallback(
  razorpayOrderId: string,
  mockStatus: 'SUCCESS' | 'FAILURE'
): Promise<VerifyPaymentResponse> {
  const res = await request<{ success: true; data: VerifyPaymentResponse }>(
    '/payments/razorpay/verify',
    {
      method: 'POST',
      body: JSON.stringify({
        mock: true,
        razorpayOrderId,
        mockStatus,
      }),
    }
  );
  return res.data;
}

export async function apiGetMyOrders(): Promise<TrackedOrder[]> {
  const res = await request<{ success: true; data: TrackedOrder[] }>('/orders/my-orders');
  return res.data;
}

export async function apiTrackOrder(orderCode: string, phone: string): Promise<TrackedOrder> {
  const qs = new URLSearchParams({
    orderCode: orderCode.trim().toUpperCase(),
    phone: phone.replace(/\D/g, ''),
  });
  const res = await request<{ success: true; data: TrackedOrder }>(
    `/orders/track?${qs.toString()}`
  );
  return res.data;
}
