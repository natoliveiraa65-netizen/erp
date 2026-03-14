export interface Product {
  id?: string;
  name: string;
  sku: string;
  category: string;
  price: number;
  stock: number;
  description: string;
  image_url: string;
  is_taxable: boolean;
  low_stock_alert: boolean;
  is_available_online: boolean;
  created_at?: string;
  updated_at?: string;
  created_by: string;
}

export interface SaleItem {
  id?: string;
  sale_id?: string;
  product_id: string;
  name: string;
  price: number;
  quantity: number;
  subtotal: number;
}

export interface Sale {
  id?: string;
  subtotal: number;
  tax: number;
  total: number;
  payment_method: string;
  created_at?: string;
  created_by: string;
  items?: SaleItem[];
}
