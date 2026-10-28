import type {
  AppRole,
  BusinessSettingsRow,
  CustomerRow,
  CustomerStatsViewRow,
  DashboardMetricsRow,
  FestivalCutoffRow,
  OrderEventRow,
  OrderItemRow,
  OrderListViewRow,
  OrderRequestItem,
  OrderRequestRow,
  OrderRow,
  OrderStatus,
  PaymentStatus,
  ProductReportRowDb,
  ProductRow,
  ProfileRow,
} from "./database";

export type { AppRole, OrderRequestItem, OrderStatus, PaymentStatus };

export type Profile = ProfileRow;
export type BusinessSettings = BusinessSettingsRow;
export type Product = ProductRow;
export type Customer = CustomerRow;
export type Order = OrderRow;
export type OrderItem = OrderItemRow;
export type CustomerWithStats = CustomerStatsViewRow;
export type OrderEvent = OrderEventRow;
export type FestivalCutoff = FestivalCutoffRow;
export type OrderRequest = OrderRequestRow;

export type OrderListItem = Omit<OrderListViewRow, "items"> & {
  items: LineItemSummary[];
};

export type SessionUser = {
  id: string;
  email: string;
  profile: Profile;
};

export type OrderWithDetails = Omit<
  OrderRow,
  "subtotal" | "discount" | "total" | "paid_amount" | "remaining_amount"
> & {
  subtotal: number;
  discount: number;
  total: number;
  paid_amount: number;
  remaining_amount: number;
  customer: Customer;
  items: OrderItem[];
};

export type LineItemSummary = {
  product_name: string;
  quantity_kg: number;
  price_per_kg: number;
  total_amount: number;
};

export type DashboardMetrics = DashboardMetricsRow;

export type ProductReportRow = ProductReportRowDb;

export type ActionState = {
  ok: boolean;
  message?: string;
  error?: string;
  fieldErrors?: Record<string, string>;
  orderId?: string;
  customerId?: string;
  productId?: string;
  requestNumber?: string;
};

export type DateRange = {
  key: RangeKey;
  from: string | null;
  to: string | null;
  label: string;
};

export type RangeKey = "today" | "week" | "month" | "custom" | "all";
