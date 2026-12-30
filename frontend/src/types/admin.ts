import type { OrderStatus, PaymentStatus } from './order';
import type { RepairStatus, ServiceMode } from './service';

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: string;
}

export interface DashboardSummary {
  stats: {
    today_orders: number;
    total_paid_revenue: number;
    low_stock_count: number;
    pending_repairs: number;
  };
  low_stock_products: {
    id: string;
    name: string;
    sku: string;
    category: string;
    stock_qty: number;
    low_stock_threshold: number;
    price: number;
  }[];
}

export interface AdminProduct {
  id: string;
  name: string;
  slug: string;
  category: string;
  brand: string;
  sku: string;
  description: string;
  specs: Record<string, string>;
  price: number;
  mrp: number;
  stock_qty: number;
  low_stock_threshold: number;
  image_url: string;
  image_urls?: string[];
  is_featured: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface AdminOrder {
  id: string;
  order_code: string;
  customer_name: string;
  customer_phone: string;
  address_line: string;
  city: string;
  pincode: string;
  subtotal: number;
  delivery_fee: number;
  total_amount: number;
  payment_status: PaymentStatus;
  order_status: OrderStatus;
  paytm_order_id: string | null;
  paytm_txn_id: string | null;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
  item_count: number;
}

export interface AdminServiceTicket {
  id: string;
  ticket_code: string;
  customer_name: string;
  customer_phone: string;
  device_type: string;
  brand_model: string;
  issue_description: string;
  service_mode: ServiceMode;
  pickup_address: string | null;
  pincode: string | null;
  status: RepairStatus;
  estimated_cost: number | null;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
}
