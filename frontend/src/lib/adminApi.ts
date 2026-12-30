import type {
  AdminOrder,
  AdminProduct,
  AdminServiceTicket,
  AdminUser,
  DashboardSummary,
} from '../types/admin';
import type { OrderStatus } from '../types/order';
import type { RepairStatus } from '../types/service';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api').replace(
  /\/$/,
  ''
);

async function adminRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}/admin${path}`, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  const payload = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(payload?.error?.message || `Admin request failed (${res.status})`);
  }
  return payload as T;
}

export async function adminLogin(email: string, password: string): Promise<AdminUser> {
  const res = await adminRequest<{ success: true; data: AdminUser }>('/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  return res.data;
}

export async function adminLogout(): Promise<void> {
  await adminRequest('/logout', { method: 'POST' });
}

export async function adminGetMe(): Promise<AdminUser | null> {
  const res = await adminRequest<{ success: true; data: AdminUser | null }>('/me');
  return res.data;
}

export async function adminGetDashboard(): Promise<DashboardSummary> {
  const res = await adminRequest<{ success: true; data: DashboardSummary }>('/dashboard');
  return res.data;
}

export async function adminGetProducts(params: {
  search?: string;
  lowStock?: boolean;
} = {}): Promise<AdminProduct[]> {
  const qs = new URLSearchParams();
  if (params.search?.trim()) qs.set('search', params.search.trim());
  if (params.lowStock) qs.set('lowStock', 'true');
  const query = qs.toString();
  const res = await adminRequest<{ success: true; data: AdminProduct[] }>(
    `/products${query ? `?${query}` : ''}`
  );
  return res.data;
}

export async function adminCreateProduct(
  payload: Omit<AdminProduct, 'id' | 'slug' | 'created_at' | 'updated_at'> & { slug?: string }
): Promise<AdminProduct> {
  const res = await adminRequest<{ success: true; data: AdminProduct }>('/products', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function adminUpdateProduct(
  id: string,
  payload: Partial<Omit<AdminProduct, 'id' | 'created_at' | 'updated_at'>>
): Promise<AdminProduct> {
  const res = await adminRequest<{ success: true; data: AdminProduct }>(`/products/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return res.data;
}

export async function adminUploadImage(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Could not read selected image.'));
    };
    reader.onerror = () => reject(new Error('Could not read selected image.'));
    reader.readAsDataURL(file);
  });

  const res = await adminRequest<{ success: true; data: { url: string; filename: string } }>(
    '/upload-image',
    {
      method: 'POST',
      body: JSON.stringify({ dataUrl }),
    }
  );
  return res.data.url;
}

export async function adminDeleteProduct(id: string): Promise<void> {
  await adminRequest(`/products/${id}`, { method: 'DELETE' });
}

export async function adminGetOrders(params: {
  orderStatus?: string;
  paymentStatus?: string;
  search?: string;
} = {}): Promise<AdminOrder[]> {
  const qs = new URLSearchParams();
  if (params.orderStatus && params.orderStatus !== 'ALL') qs.set('orderStatus', params.orderStatus);
  if (params.paymentStatus && params.paymentStatus !== 'ALL') qs.set('paymentStatus', params.paymentStatus);
  if (params.search?.trim()) qs.set('search', params.search.trim());
  const query = qs.toString();
  const res = await adminRequest<{ success: true; data: AdminOrder[] }>(
    `/orders${query ? `?${query}` : ''}`
  );
  return res.data;
}

export async function adminUpdateOrderStatus(
  id: string,
  order_status: OrderStatus,
  admin_note?: string
): Promise<void> {
  await adminRequest(`/orders/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ order_status, admin_note }),
  });
}

export async function adminGetServices(params: {
  status?: string;
  search?: string;
} = {}): Promise<AdminServiceTicket[]> {
  const qs = new URLSearchParams();
  if (params.status && params.status !== 'ALL') qs.set('status', params.status);
  if (params.search?.trim()) qs.set('search', params.search.trim());
  const query = qs.toString();
  const res = await adminRequest<{ success: true; data: AdminServiceTicket[] }>(
    `/services${query ? `?${query}` : ''}`
  );
  return res.data;
}

export async function adminUpdateService(
  id: string,
  payload: {
    status?: RepairStatus;
    estimated_cost?: number | null;
    admin_note?: string | null;
  }
): Promise<AdminServiceTicket> {
  const res = await adminRequest<{ success: true; data: AdminServiceTicket }>(`/services/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return res.data;
}
