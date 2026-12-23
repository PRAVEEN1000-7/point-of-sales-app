export type Role = "super_admin" | "cashier";

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  is_active: boolean;
  created_at: string;
}

export interface Product {
  id: number;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  is_active: boolean;
  created_at: string;
}

export interface BillItem {
  id: number;
  product_id: number | null;
  product_name: string;
  quantity: number;
  unit_price: number;
  line_total: number;
}

export interface Bill {
  id: number;
  bill_number: string;
  customer_name: string;
  customer_contact: string;
  total_amount: number;
  created_at: string;
  created_by_id: number;
  created_by_name: string | null;
  items: BillItem[];
}

export interface BillListItem {
  id: number;
  bill_number: string;
  customer_name: string;
  customer_contact: string;
  total_amount: number;
  created_at: string;
  created_by_name: string | null;
  item_count: number;
}

export interface DayPoint {
  date: string;
  amount: number;
  orders: number;
}

export interface ProductPoint {
  name: string;
  quantity: number;
}

export interface DashboardSummary {
  todays_sales: number;
  todays_orders: number;
  most_sold_product: string | null;
  most_sold_quantity: number;
  best_sales_day: string | null;
  best_sales_day_amount: number;
  total_sales: number;
  total_orders: number;
  sales_last_7_days: DayPoint[];
  top_products: ProductPoint[];
}

export interface CartLine {
  product: Product;
  quantity: number;
}
