export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type AppRole = "admin" | "staff";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "ready"
  | "delivered"
  | "cancelled";

export type PaymentStatus = "unpaid" | "partially_paid" | "paid";

export type ProfileRow = {
  id: string;
  user_id: string;
  full_name: string;
  role: AppRole;
  created_at: string;
  updated_at: string;
};

export type BusinessSettingsRow = {
  id: number;
  business_name: string;
  tagline: string;
  mobile: string;
  whatsapp: string;
  address: string;
  logo_url: string | null;
  receipt_note: string;
  receipt_terms: string;
  daily_capacity_kg: number;
  created_at: string;
  updated_at: string;
};

export type ProductRow = {
  id: string;
  name: string;
  price_per_kg: number;
  description: string | null;
  image_url: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
};

export type CustomerRow = {
  id: string;
  name: string;
  mobile: string;
  whatsapp: string | null;
  address: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type OrderRow = {
  id: string;
  order_number: string;
  customer_id: string;
  order_date: string;
  delivery_date: string;
  status: OrderStatus;
  payment_status: PaymentStatus;
  subtotal: number;
  discount: number;
  total: number;
  paid_amount: number;
  remaining_amount: number;
  prepared_by: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type OrderItemRow = {
  id: string;
  order_id: string;
  product_id: string;
  product_name: string;
  quantity_kg: number;
  price_per_kg: number;
  total_amount: number;
  created_at: string;
};

export type OrderListViewRow = {
  id: string;
  order_number: string;
  order_date: string;
  delivery_date: string;
  status: OrderStatus;
  payment_status: PaymentStatus;
  subtotal: number;
  discount: number;
  total: number;
  paid_amount: number;
  remaining_amount: number;
  prepared_by: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  customer_id: string;
  customer_name: string;
  customer_mobile: string;
  customer_whatsapp: string | null;
  customer_address: string | null;
  total_kg: number;
  item_count: number;
  product_ids: string[];
  product_names: string;
  items: Json;
};

export type CustomerStatsViewRow = {
  id: string;
  name: string;
  mobile: string;
  whatsapp: string | null;
  address: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  total_orders: number;
  active_orders: number;
  delivered_orders: number;
  cancelled_orders: number;
  last_order_date: string | null;
  total_kg: number;
  total_spent: number;
  total_paid: number;
  total_remaining: number;
};

export type DashboardMetricsRow = {
  total_orders: number;
  orders_today: number;
  pending_orders: number;
  confirmed_orders: number;
  preparing_orders: number;
  ready_orders: number;
  delivered_orders: number;
  cancelled_orders: number;
  total_kg: number;
  total_order_value: number;
  total_paid: number;
  total_remaining: number;
};

export type ProductReportRowDb = {
  product_id: string;
  product_name: string;
  image_url: string | null;
  active: boolean;
  order_count: number;
  total_kg: number;
  total_sales: number;
  pending_kg: number;
  confirmed_kg: number;
  preparing_kg: number;
  ready_kg: number;
  delivered_kg: number;
  cancelled_kg: number;
};

export type OrderEventRow = {
  id: string;
  order_id: string;
  event_type: "created" | "status" | "payment" | "delivery" | "updated";
  summary: string;
  detail: string | null;
  actor_id: string | null;
  actor_name: string | null;
  created_at: string;
};

export type FestivalCutoffRow = {
  id: string;
  title: string;
  order_by: string;
  delivery_from: string;
  delivery_to: string;
  note: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
};

export type OrderRequestItem = {
  product_id: string;
  product_name: string;
  quantity_kg: number;
  price_per_kg: number;
};

export type OrderRequestRow = {
  id: string;
  request_number: string;
  customer_name: string;
  customer_mobile: string;
  customer_whatsapp: string | null;
  customer_address: string | null;
  delivery_date: string | null;
  note: string | null;
  items: OrderRequestItem[];
  status: "new" | "contacted" | "converted" | "dismissed";
  order_id: string | null;
  order_number: string | null;
  created_at: string;
  updated_at: string;
};
