export type StockStatus = 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';

export interface Product {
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
  stock_status: StockStatus;
  image_url: string;
  image_urls?: string[];
  is_featured: boolean;
  created_at: string;
  updated_at: string;
}

export interface CategorySummary {
  name: string;
  count: number;
}

export interface ProductsListResponse {
  success: true;
  data: Product[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  brand: string;
  price: number;
  mrp: number;
  image_url: string;
  quantity: number;
  stock_qty: number;
  stock_status: StockStatus;
}
