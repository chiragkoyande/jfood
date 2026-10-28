import "server-only";

import { cache } from "react";
import { hasDatabaseEnv, queryOne, queryRows } from "@/lib/db";
import {
  imageUrlFromMap,
  isStoragePath,
  resolveAssetUrl,
  resolveProductImages,
} from "@/lib/images";
import { DEFAULT_SETTINGS, PAGE_SIZE } from "@/lib/constants";
import { addDaysISO, todayISO } from "@/lib/dates";
import type {
  BusinessSettings,
  CustomerWithStats,
  DashboardMetrics,
  DateRange,
  FestivalCutoff,
  LineItemSummary,
  OrderEvent,
  OrderListItem,
  OrderRequest,
  OrderStatus,
  OrderWithDetails,
  PaymentStatus,
  Product,
  ProductReportRow,
  Profile,
} from "@/types";
import type {
  BusinessSettingsRow,
  CustomerRow,
  CustomerStatsViewRow,
  DashboardMetricsRow,
  OrderItemRow,
  OrderListViewRow,
  OrderRow,
  ProductReportRowDb,
  ProductRow,
  ProfileRow,
} from "@/types/database";

export type ProductWithImage = Product & { display_image_url: string | null };

export type SettingsBundle = {
  settings: BusinessSettings;
  logoUrl: string | null;
  error?: string;
};

type CountRow = { count: number };

const ORDER_COLUMNS = `
  id,
  order_number,
  customer_id,
  to_char(order_date, 'YYYY-MM-DD') as order_date,
  to_char(delivery_date, 'YYYY-MM-DD') as delivery_date,
  status,
  payment_status,
  subtotal::float8 as subtotal,
  discount::float8 as discount,
  total::float8 as total,
  paid_amount::float8 as paid_amount,
  remaining_amount::float8 as remaining_amount,
  prepared_by,
  notes,
  created_by,
  created_at::text as created_at,
  updated_at::text as updated_at
`;

const ORDER_ITEM_COLUMNS = `
  id,
  order_id,
  product_id,
  product_name,
  quantity_kg::float8 as quantity_kg,
  price_per_kg::float8 as price_per_kg,
  total_amount::float8 as total_amount,
  created_at::text as created_at
`;

const ORDER_LIST_COLUMNS = `
  id,
  order_number,
  to_char(order_date, 'YYYY-MM-DD') as order_date,
  to_char(delivery_date, 'YYYY-MM-DD') as delivery_date,
  status,
  payment_status,
  subtotal,
  discount,
  total,
  paid_amount,
  remaining_amount,
  prepared_by,
  notes,
  created_at::text as created_at,
  updated_at::text as updated_at,
  customer_id,
  customer_name,
  customer_mobile,
  customer_whatsapp,
  customer_address,
  total_kg,
  item_count,
  product_ids,
  product_names,
  items
`;

const CUSTOMER_STATS_COLUMNS = `
  id,
  name,
  mobile,
  whatsapp,
  address,
  notes,
  created_at::text as created_at,
  updated_at::text as updated_at,
  total_orders,
  active_orders,
  delivered_orders,
  cancelled_orders,
  to_char(last_order_date, 'YYYY-MM-DD') as last_order_date,
  total_kg,
  total_spent,
  total_paid,
  total_remaining
`;

export const getSettings = cache(async (): Promise<SettingsBundle> => {
  if (!hasDatabaseEnv()) {
    return { settings: DEFAULT_SETTINGS, logoUrl: null };
  }

  try {
    const settings = await queryOne<BusinessSettingsRow>(
      `select
         id,
         business_name,
         tagline,
         mobile,
         whatsapp,
         address,
         logo_url,
         receipt_note,
         receipt_terms,
         daily_capacity_kg::float8 as daily_capacity_kg,
         created_at::text as created_at,
         updated_at::text as updated_at
       from public.business_settings
       where id = 1`,
    );

    if (!settings) {
      return {
        settings: DEFAULT_SETTINGS,
        logoUrl: null,
        error: "Business settings have not been created yet.",
      };
    }

    const logoUrl = await resolveAssetUrl(settings.logo_url, "brand-assets");

    return { settings, logoUrl };
  } catch {
    return { settings: DEFAULT_SETTINGS, logoUrl: null };
  }
});

export async function getProducts(options?: {
  includeInactive?: boolean;
}): Promise<ProductWithImage[]> {
  const products = await queryRows<ProductRow>(
    `select
       id,
       name,
       price_per_kg::float8 as price_per_kg,
       description,
       image_url,
       active,
       created_at::text as created_at,
       updated_at::text as updated_at
     from public.products
     ${options?.includeInactive ? "" : "where active = true"}
     order by active desc, name asc`,
  );

  const imageMap = await resolveProductImages(products);
  return products.map((product) => ({
    ...product,
    display_image_url: imageUrlFromMap(product.image_url, imageMap),
  }));
}

async function loadMetrics(
  from: string | null,
  to: string | null,
): Promise<DashboardMetrics> {
  const row = await queryOne<DashboardMetricsRow>(
    `select
       total_orders::int as total_orders,
       orders_today::int as orders_today,
       pending_orders::int as pending_orders,
       confirmed_orders::int as confirmed_orders,
       preparing_orders::int as preparing_orders,
       ready_orders::int as ready_orders,
       delivered_orders::int as delivered_orders,
       cancelled_orders::int as cancelled_orders,
       total_kg::float8 as total_kg,
       total_order_value::float8 as total_order_value,
       total_paid::float8 as total_paid,
       total_remaining::float8 as total_remaining
     from public.get_dashboard_metrics($1::date, $2::date)`,
    [from, to],
  );

  return row ?? emptyMetrics();
}

async function loadReport(
  from: string | null,
  to: string | null,
): Promise<ProductReportRow[]> {
  const rows = await queryRows<ProductReportRowDb>(
    `select
       product_id,
       product_name,
       image_url,
       active,
       order_count::int as order_count,
       total_kg::float8 as total_kg,
       total_sales::float8 as total_sales,
       pending_kg::float8 as pending_kg,
       confirmed_kg::float8 as confirmed_kg,
       preparing_kg::float8 as preparing_kg,
       ready_kg::float8 as ready_kg,
       delivered_kg::float8 as delivered_kg,
       cancelled_kg::float8 as cancelled_kg
     from public.get_product_report($1::date, $2::date)`,
    [from, to],
  );

  const imageMap = await resolveProductImages(rows);

  return rows.map((row) => ({
    ...row,
    image_url: isStoragePath(row.image_url)
      ? (imageMap.get(row.image_url as string) ?? null)
      : row.image_url,
  }));
}

export async function getDashboardData(range: DateRange): Promise<{
  metrics: DashboardMetrics;
  report: ProductReportRow[];
  recentOrders: OrderListItem[];
  upcomingOrders: OrderListItem[];
}> {
  const [metrics, report, recentRows, upcomingRows] = await Promise.all([
    loadMetrics(range.from, range.to),
    loadReport(range.from, range.to),
    queryRows<OrderListViewRow>(
      `select ${ORDER_LIST_COLUMNS}
       from public.order_list_view
       where ($1::date is null or order_date >= $1::date)
         and ($2::date is null or order_date <= $2::date)
       order by created_at desc
       limit 6`,
      [range.from, range.to],
    ),
    queryRows<OrderListViewRow>(
      `select ${ORDER_LIST_COLUMNS}
       from public.order_list_view
       where delivery_date >= $1::date
         and status in ('pending', 'confirmed', 'preparing', 'ready')
       order by delivery_date asc, created_at asc
       limit 5`,
      [todayISO()],
    ),
  ]);

  return {
    metrics,
    report,
    recentOrders: recentRows.map(normaliseOrderListItem),
    upcomingOrders: upcomingRows.map(normaliseOrderListItem),
  };
}

export type ProductionLine = {
  product_name: string;
  total_kg: number;
  order_count: number;
};

export type TodayBoard = {
  metrics: DashboardMetrics;
  productionDate: string | null;
  production: ProductionLine[];
  productionKg: number;
  productionOrders: number;
  deliveries: OrderListItem[];
  nextDeliveryDate: string | null;
  todayValue: number;
};

/**
 * The Today board deliberately reads forward-looking data: what has to be
 * cooked next, what leaves the kitchen next, and what is still owed. Money
 * and production are separate queries so the board stays cheap to render.
 */
export async function getTodayBoard(
  today = todayISO(),
): Promise<TodayBoard> {
  const [metrics, productionRows, deliveryRows, nextDelivery, todayValue] =
    await Promise.all([
      loadMetrics(null, null),
      queryRows<ProductionLine & { delivery_date: string }>(
        `select
           to_char(o.delivery_date, 'YYYY-MM-DD') as delivery_date,
           oi.product_name,
           round(sum(oi.quantity_kg), 3)::float8 as total_kg,
           count(distinct o.id)::int as order_count
         from public.order_items oi
         join public.orders o on o.id = oi.order_id
         where o.delivery_date >= $1::date
           and o.delivery_date <= $1::date + 21
           and o.status in ('pending', 'confirmed', 'preparing', 'ready')
         group by o.delivery_date, oi.product_name
         order by o.delivery_date asc, oi.product_name asc`,
        [today],
      ),
      queryRows<OrderListViewRow>(
        `select ${ORDER_LIST_COLUMNS}
         from public.order_list_view
         where delivery_date >= $1::date
           and status in ('pending', 'confirmed', 'preparing', 'ready')
         order by delivery_date asc, created_at asc
         limit 8`,
        [today],
      ),
      queryOne<{ delivery_date: string | null }>(
        `select to_char(min(delivery_date), 'YYYY-MM-DD') as delivery_date
         from public.orders
         where delivery_date >= $1::date
           and status in ('pending', 'confirmed', 'preparing', 'ready')`,
        [today],
      ),
      queryOne<{ value: number }>(
        `select coalesce(round(sum(total), 2), 0)::float8 as value
         from public.orders
         where order_date = $1::date
           and status <> 'cancelled'`,
        [today],
      ),
    ]);

  // Prefer tomorrow's batch; if tomorrow is empty, show the next date that
  // actually has preparation. Never invent a production plan.
  const byDate = new Map<string, ProductionLine[]>();
  for (const row of productionRows) {
    const lines = byDate.get(row.delivery_date) ?? [];
    lines.push({
      product_name: row.product_name,
      total_kg: Number(row.total_kg),
      order_count: Number(row.order_count),
    });
    byDate.set(row.delivery_date, lines);
  }

  const tomorrow = new Date(`${today}T12:00:00Z`);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  const tomorrowISO = tomorrow.toISOString().slice(0, 10);

  const productionDate =
    (byDate.has(tomorrowISO) ? tomorrowISO : null) ??
    [...byDate.keys()].sort()[0] ??
    null;
  const production = productionDate ? (byDate.get(productionDate) ?? []) : [];

  return {
    metrics,
    productionDate,
    production,
    productionKg: production.reduce((sum, line) => sum + line.total_kg, 0),
    productionOrders: production.reduce(
      (max, line) => Math.max(max, line.order_count),
      0,
    ),
    deliveries: deliveryRows.map(normaliseOrderListItem),
    nextDeliveryDate: nextDelivery?.delivery_date ?? null,
    todayValue: Number(todayValue?.value ?? 0),
  };
}

export type OrderFilters = {
  search?: string;
  status?: string;
  paymentStatus?: string;
  productId?: string;
  preparedBy?: string;
  from?: string;
  to?: string;
  page?: number;
};

export async function getOrders(filters: OrderFilters): Promise<{
  orders: OrderListItem[];
  count: number;
  page: number;
  pageCount: number;
}> {
  const page = Math.max(1, Math.floor(Number(filters.page) || 1));
  const offset = (page - 1) * PAGE_SIZE;

  const values: unknown[] = [];
  const param = (value: unknown) => {
    values.push(value);
    return `$${values.length}`;
  };
  const clauses: string[] = [];

  const term = sanitiseSearchTerm(filters.search);
  if (term) {
    const like = param(`%${term}%`);
    clauses.push(
      `(order_number ilike ${like}
        or customer_name ilike ${like}
        or customer_mobile ilike ${like}
        or product_names ilike ${like}
        or prepared_by ilike ${like})`,
    );
  }

  if (isOrderStatus(filters.status)) {
    clauses.push(`status = ${param(filters.status)}`);
  }

  if (isPaymentStatus(filters.paymentStatus)) {
    clauses.push(`payment_status = ${param(filters.paymentStatus)}`);
  }

  if (filters.productId && isUuid(filters.productId)) {
    clauses.push(`${param(filters.productId)}::uuid = any(product_ids)`);
  }

  const preparedBy = filters.preparedBy?.trim();
  if (preparedBy) {
    clauses.push(`prepared_by ilike ${param(`%${sanitiseSearchTerm(preparedBy)}%`)}`);
  }

  if (isDateString(filters.from)) {
    clauses.push(`order_date >= ${param(filters.from)}::date`);
  }

  if (isDateString(filters.to)) {
    clauses.push(`order_date <= ${param(filters.to)}::date`);
  }

  const where = clauses.length ? `where ${clauses.join(" and ")}` : "";

  const countRow = await queryOne<CountRow>(
    `select count(*)::int as count from public.order_list_view ${where}`,
    values,
  );

  const rows = await queryRows<OrderListViewRow>(
    `select ${ORDER_LIST_COLUMNS}
     from public.order_list_view
     ${where}
     order by order_date desc, created_at desc
     limit ${param(PAGE_SIZE)} offset ${param(offset)}`,
    values,
  );

  const total = countRow?.count ?? 0;

  return {
    orders: rows.map(normaliseOrderListItem),
    count: total,
    page,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

export async function getOrderDetails(
  id: string,
): Promise<OrderWithDetails | null> {
  const order = await queryOne<OrderRow>(
    `select ${ORDER_COLUMNS}
     from public.orders
     where id = $1::uuid`,
    [id],
  );

  if (!order) return null;

  const [customer, items] = await Promise.all([
    queryOne<CustomerRow>(
      `select
         id,
         name,
         mobile,
         whatsapp,
         address,
         notes,
         created_at::text as created_at,
         updated_at::text as updated_at
       from public.customers
       where id = $1::uuid`,
      [order.customer_id],
    ),
    queryRows<OrderItemRow>(
      `select ${ORDER_ITEM_COLUMNS}
       from public.order_items
       where order_id = $1::uuid
       order by created_at asc, product_name asc`,
      [id],
    ),
  ]);

  if (!customer) return null;

  return { ...order, customer, items };
}

export async function getCustomers(options: {
  search?: string;
  page?: number;
}): Promise<{
  customers: CustomerWithStats[];
  count: number;
  page: number;
  pageCount: number;
}> {
  const page = Math.max(1, Math.floor(Number(options.page) || 1));
  const offset = (page - 1) * PAGE_SIZE;

  const values: unknown[] = [];
  const param = (value: unknown) => {
    values.push(value);
    return `$${values.length}`;
  };
  const clauses: string[] = [];

  const term = sanitiseSearchTerm(options.search);
  if (term) {
    const like = param(`%${term}%`);
    clauses.push(`(name ilike ${like} or mobile ilike ${like})`);
  }

  const where = clauses.length ? `where ${clauses.join(" and ")}` : "";

  const countRow = await queryOne<CountRow>(
    `select count(*)::int as count from public.customer_stats_view ${where}`,
    values,
  );

  const rows = await queryRows<CustomerStatsViewRow>(
    `select ${CUSTOMER_STATS_COLUMNS}
     from public.customer_stats_view
     ${where}
     order by last_order_date desc nulls last, created_at desc
     limit ${param(PAGE_SIZE)} offset ${param(offset)}`,
    values,
  );

  const total = countRow?.count ?? 0;

  return {
    customers: rows.map(normaliseCustomerStats),
    count: total,
    page,
    pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

export async function getCustomer(
  id: string,
): Promise<CustomerWithStats | null> {
  const row = await queryOne<CustomerStatsViewRow>(
    `select ${CUSTOMER_STATS_COLUMNS}
     from public.customer_stats_view
     where id = $1::uuid`,
    [id],
  );

  return row ? normaliseCustomerStats(row) : null;
}

export async function getCustomerOrders(
  customerId: string,
): Promise<OrderListItem[]> {
  const rows = await queryRows<OrderListViewRow>(
    `select ${ORDER_LIST_COLUMNS}
     from public.order_list_view
     where customer_id = $1::uuid
     order by order_date desc, created_at desc`,
    [customerId],
  );

  return rows.map(normaliseOrderListItem);
}

export async function searchCustomers(
  term: string,
  limit = 8,
): Promise<CustomerWithStats[]> {
  const clean = sanitiseSearchTerm(term);
  const safeLimit = Math.min(Math.max(Math.floor(Number(limit) || 8), 1), 20);

  const values: unknown[] = [];
  const clauses: string[] = [];

  if (clean) {
    values.push(`%${clean}%`);
    clauses.push(`(name ilike $1 or mobile ilike $1)`);
  }

  const where = clauses.length ? `where ${clauses.join(" and ")}` : "";
  values.push(safeLimit);

  const rows = await queryRows<CustomerStatsViewRow>(
    `select ${CUSTOMER_STATS_COLUMNS}
     from public.customer_stats_view
     ${where}
     order by last_order_date desc nulls last, name asc
     limit $${values.length}::int`,
    values,
  );

  return rows.map(normaliseCustomerStats);
}

export async function getQuickCustomerOrders(
  customerId: string,
): Promise<{ customer: CustomerWithStats | null; orders: OrderListItem[] }> {
  const [customer, orders] = await Promise.all([
    getCustomer(customerId),
    getCustomerOrders(customerId),
  ]);
  return { customer, orders: orders.slice(0, 5) };
}

export async function getReportData(range: DateRange): Promise<{
  report: ProductReportRow[];
  metrics: DashboardMetrics;
}> {
  const [report, metrics] = await Promise.all([
    loadReport(range.from, range.to),
    loadMetrics(range.from, range.to),
  ]);

  return { report, metrics };
}

export async function getTeamMembers(): Promise<Profile[]> {
  return queryRows<ProfileRow>(
    `select id, user_id, full_name, role, created_at::text as created_at, updated_at::text as updated_at
     from public.profiles
     order by created_at asc`,
  );
}

export async function getDashboardStatusCounts(
  range: DateRange,
): Promise<DashboardMetrics> {
  return loadMetrics(range.from, range.to);
}

// ---------------------------------------------------------------------------
// Kitchen board, delivery sheets and festival cut-offs
// ---------------------------------------------------------------------------

export type ProductionDay = {
  date: string;
  orders: OrderListItem[];
  lines: ProductionLine[];
  totalKg: number;
  capacityKg: number;
  cutoff: FestivalCutoff | null;
};

export type ProductionBoard = {
  days: ProductionDay[];
  capacityKg: number;
  cutoffs: FestivalCutoff[];
  nextDeliveryDate: string | null;
};

export async function getFestivalCutoffs(
  activeOnly = false,
): Promise<FestivalCutoff[]> {
  return queryRows<FestivalCutoff>(
    `select
       id,
       title,
       order_by::text as order_by,
       delivery_from::text as delivery_from,
       delivery_to::text as delivery_to,
       note,
       active,
       created_at::text as created_at,
       updated_at::text as updated_at
     from public.festival_cutoffs
     ${activeOnly ? "where active = true" : ""}
     order by delivery_from asc, order_by asc`,
  );
}

export async function getProductionBoard(
  startDate = todayISO(),
  dayCount = 14,
): Promise<ProductionBoard> {
  const days = Math.min(Math.max(Math.floor(dayCount) || 14, 1), 60);
  const endDate = addDaysISO(startDate, days - 1);

  const [{ settings }, cutoffs, orderRows, lineRows] = await Promise.all([
    getSettings(),
    getFestivalCutoffs(true),
    queryRows<OrderListViewRow>(
      `select ${ORDER_LIST_COLUMNS}
       from public.order_list_view
       where delivery_date between $1::date and $2::date
         and status in ('pending', 'confirmed', 'preparing', 'ready')
       order by delivery_date asc, created_at asc`,
      [startDate, endDate],
    ),
    queryRows<ProductionLine & { delivery_date: string }>(
      `select
         to_char(o.delivery_date, 'YYYY-MM-DD') as delivery_date,
         oi.product_name,
         round(sum(oi.quantity_kg), 3)::float8 as total_kg,
         count(distinct o.id)::int as order_count
       from public.order_items oi
       join public.orders o on o.id = oi.order_id
       where o.delivery_date between $1::date and $2::date
         and o.status in ('pending', 'confirmed', 'preparing', 'ready')
       group by o.delivery_date, oi.product_name
       order by o.delivery_date asc, oi.product_name asc`,
      [startDate, endDate],
    ),
  ]);

  const ordersByDate = new Map<string, OrderListItem[]>();
  for (const order of orderRows) {
    const list = ordersByDate.get(order.delivery_date) ?? [];
    list.push(normaliseOrderListItem(order));
    ordersByDate.set(order.delivery_date, list);
  }

  const linesByDate = new Map<string, ProductionLine[]>();
  for (const row of lineRows) {
    const list = linesByDate.get(row.delivery_date) ?? [];
    list.push({
      product_name: row.product_name,
      total_kg: Number(row.total_kg),
      order_count: Number(row.order_count),
    });
    linesByDate.set(row.delivery_date, list);
  }

  const boardDays: ProductionDay[] = Array.from({ length: days }, (_, index) => {
    const date = addDaysISO(startDate, index);
    const lines = linesByDate.get(date) ?? [];
    return {
      date,
      orders: ordersByDate.get(date) ?? [],
      lines,
      totalKg: lines.reduce((sum, line) => sum + line.total_kg, 0),
      capacityKg: Number(settings.daily_capacity_kg),
      cutoff:
        cutoffs.find(
          (cutoff) => date >= cutoff.delivery_from && date <= cutoff.delivery_to,
        ) ?? null,
    };
  });

  return {
    days: boardDays,
    capacityKg: Number(settings.daily_capacity_kg),
    cutoffs,
    nextDeliveryDate:
      boardDays.find((day) => day.orders.length > 0)?.date ?? null,
  };
}

export type DeliverySheet = {
  date: string;
  orders: OrderListItem[];
  lines: ProductionLine[];
  totalKg: number;
  capacityKg: number;
  cutoff: FestivalCutoff | null;
};

export async function getDeliverySheet(date: string): Promise<DeliverySheet> {
  const [{ settings }, cutoffs, orderRows, lineRows] = await Promise.all([
    getSettings(),
    getFestivalCutoffs(true),
    queryRows<OrderListViewRow>(
      `select ${ORDER_LIST_COLUMNS}
       from public.order_list_view
       where delivery_date = $1::date
         and status <> 'cancelled'
       order by created_at asc`,
      [date],
    ),
    queryRows<ProductionLine & { delivery_date: string }>(
      `select
         to_char(o.delivery_date, 'YYYY-MM-DD') as delivery_date,
         oi.product_name,
         round(sum(oi.quantity_kg), 3)::float8 as total_kg,
         count(distinct o.id)::int as order_count
       from public.order_items oi
       join public.orders o on o.id = oi.order_id
       where o.delivery_date = $1::date
         and o.status <> 'cancelled'
       group by o.delivery_date, oi.product_name
       order by oi.product_name asc`,
      [date],
    ),
  ]);

  const lines = lineRows.map((row) => ({
    product_name: row.product_name,
    total_kg: Number(row.total_kg),
    order_count: Number(row.order_count),
  }));

  return {
    date,
    orders: orderRows.map(normaliseOrderListItem),
    lines,
    totalKg: lines.reduce((sum, line) => sum + line.total_kg, 0),
    capacityKg: Number(settings.daily_capacity_kg),
    cutoff:
      cutoffs.find(
        (cutoff) => date >= cutoff.delivery_from && date <= cutoff.delivery_to,
      ) ?? null,
  };
}

// ---------------------------------------------------------------------------
// Payment ledger
// ---------------------------------------------------------------------------

export type PaymentLedgerEvent = OrderEvent & {
  order_number: string;
  customer_id: string;
  customer_name: string;
};

export type PaymentLedger = {
  openOrders: OrderListItem[];
  totalOutstanding: number;
  totalOverdue: number;
  totalCollected: number;
  totalBilled: number;
  openOrderCount: number;
  recentPayments: PaymentLedgerEvent[];
};

type PaymentTotalsRow = {
  outstanding: number;
  overdue: number;
  collected: number;
  billed: number;
  open_orders: number;
};

export async function getPaymentLedger(): Promise<PaymentLedger> {
  const today = todayISO();
  const [openRows, totals, paymentRows] = await Promise.all([
    queryRows<OrderListViewRow>(
      `select ${ORDER_LIST_COLUMNS}
       from public.order_list_view
       where remaining_amount > 0
         and status <> 'cancelled'
       order by delivery_date asc, created_at asc`,
    ),
    queryOne<PaymentTotalsRow>(
      `select
         coalesce(round(sum(remaining_amount) filter (where status <> 'cancelled'), 2), 0)::float8 as outstanding,
         coalesce(round(sum(remaining_amount) filter (
           where status <> 'cancelled' and delivery_date < $1::date
         ), 2), 0)::float8 as overdue,
         coalesce(round(sum(paid_amount) filter (where status <> 'cancelled'), 2), 0)::float8 as collected,
         coalesce(round(sum(total) filter (where status <> 'cancelled'), 2), 0)::float8 as billed,
         count(*) filter (
           where status <> 'cancelled' and remaining_amount > 0
         )::int as open_orders
       from public.orders`,
      [today],
    ),
    queryRows<PaymentLedgerEvent>(
      `select
         e.id,
         e.order_id,
         e.event_type,
         e.summary,
         e.detail,
         e.actor_id,
         p.full_name as actor_name,
         e.created_at::text as created_at,
         o.order_number,
         o.customer_id,
         c.name as customer_name
       from public.order_events e
       join public.orders o on o.id = e.order_id
       join public.customers c on c.id = o.customer_id
       left join public.profiles p on p.user_id = e.actor_id
       where e.event_type = 'payment'
       order by e.created_at desc
       limit 12`,
    ),
  ]);

  return {
    openOrders: openRows.map(normaliseOrderListItem),
    totalOutstanding: Number(totals?.outstanding ?? 0),
    totalOverdue: Number(totals?.overdue ?? 0),
    totalCollected: Number(totals?.collected ?? 0),
    totalBilled: Number(totals?.billed ?? 0),
    openOrderCount: Number(totals?.open_orders ?? 0),
    recentPayments: paymentRows,
  };
}

// ---------------------------------------------------------------------------
// Order timeline
// ---------------------------------------------------------------------------

export async function getOrderEvents(orderId: string): Promise<OrderEvent[]> {
  return queryRows<OrderEvent>(
    `select
       e.id,
       e.order_id,
       e.event_type,
       e.summary,
       e.detail,
       e.actor_id,
       p.full_name as actor_name,
       e.created_at::text as created_at
     from public.order_events e
     left join public.profiles p on p.user_id = e.actor_id
     where e.order_id = $1::uuid
     order by e.created_at desc`,
    [orderId],
  );
}

// ---------------------------------------------------------------------------
// Online order requests
// ---------------------------------------------------------------------------

type OrderRequestQueryRow = Omit<OrderRequest, "items" | "order_number"> & {
  items: unknown;
  order_number: string | null;
};

const ORDER_REQUEST_COLUMNS = `
  r.id,
  r.request_number,
  r.customer_name,
  r.customer_mobile,
  r.customer_whatsapp,
  r.customer_address,
  to_char(r.delivery_date, 'YYYY-MM-DD') as delivery_date,
  r.note,
  r.items,
  r.status,
  r.order_id,
  o.order_number,
  r.created_at::text as created_at,
  r.updated_at::text as updated_at
`;

export async function getOrderRequests(
  status?: string,
): Promise<OrderRequest[]> {
  const rows = await queryRows<OrderRequestQueryRow>(
    `select ${ORDER_REQUEST_COLUMNS}
     from public.order_requests r
     left join public.orders o on o.id = r.order_id
     where ($1::text is null or r.status = $1)
     order by
       case r.status when 'new' then 0 when 'contacted' then 1 else 2 end,
       r.created_at desc`,
    [status ?? null],
  );

  return rows.map(normaliseOrderRequest);
}

export async function getOrderRequest(
  id: string,
): Promise<OrderRequest | null> {
  const row = await queryOne<OrderRequestQueryRow>(
    `select ${ORDER_REQUEST_COLUMNS}
     from public.order_requests r
     left join public.orders o on o.id = r.order_id
     where r.id = $1::uuid`,
    [id],
  );

  return row ? normaliseOrderRequest(row) : null;
}

export async function getNewOrderRequestCount(): Promise<number> {
  const row = await queryOne<CountRow>(
    `select count(*)::int as count
     from public.order_requests
     where status = 'new'`,
  );
  return Number(row?.count ?? 0);
}

function normaliseOrderRequest(row: OrderRequestQueryRow): OrderRequest {
  const items = Array.isArray(row.items)
    ? row.items
        .map((item) => {
          if (!item || typeof item !== "object" || Array.isArray(item)) {
            return null;
          }
          const record = item as Record<string, unknown>;
          return {
            product_id: String(record.product_id ?? ""),
            product_name: String(record.product_name ?? ""),
            quantity_kg: Number(record.quantity_kg ?? 0),
            price_per_kg: Number(record.price_per_kg ?? 0),
          };
        })
        .filter(
          (item): item is OrderRequest["items"][number] =>
            Boolean(item && item.product_id && item.quantity_kg > 0),
        )
    : [];

  return { ...row, items };
}

export function isUuid(value: string | undefined | null): boolean {
  return Boolean(
    value &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        value,
      ),
  );
}

export function sanitiseSearchTerm(
  value: string | null | undefined,
): string {
  return (value ?? "")
    .replace(/[,%()*]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

export function isOrderStatus(
  value: string | undefined | null,
): value is OrderStatus {
  return Boolean(
    value &&
      ["pending", "confirmed", "preparing", "ready", "delivered", "cancelled"].includes(
        value,
      ),
  );
}

export function isPaymentStatus(
  value: string | undefined | null,
): value is PaymentStatus {
  return Boolean(
    value && ["unpaid", "partially_paid", "paid"].includes(value),
  );
}

export function isDateString(
  value: string | undefined | null,
): value is string {
  return Boolean(value && /^\d{4}-\d{2}-\d{2}$/.test(value));
}

export function normaliseOrderListItem(
  row: OrderListViewRow,
): OrderListItem {
  return {
    ...row,
    total_kg: Number(row.total_kg),
    item_count: Number(row.item_count),
    product_ids: Array.isArray(row.product_ids) ? row.product_ids : [],
    items: normaliseLineItems(row.items),
  };
}

function normaliseLineItems(value: unknown): LineItemSummary[] {
  if (!Array.isArray(value)) return [];

  return value
    .map((item) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) return null;
      const record = item as Record<string, unknown>;
      return {
        product_name: String(record.product_name ?? ""),
        quantity_kg: Number(record.quantity_kg ?? 0),
        price_per_kg: Number(record.price_per_kg ?? 0),
        total_amount: Number(record.total_amount ?? 0),
      };
    })
    .filter((item): item is LineItemSummary => Boolean(item));
}

export function normaliseCustomerStats(
  row: CustomerStatsViewRow,
): CustomerWithStats {
  return {
    ...row,
    total_orders: Number(row.total_orders),
    active_orders: Number(row.active_orders),
    delivered_orders: Number(row.delivered_orders),
    cancelled_orders: Number(row.cancelled_orders),
    total_kg: Number(row.total_kg),
    total_spent: Number(row.total_spent),
    total_paid: Number(row.total_paid),
    total_remaining: Number(row.total_remaining),
  };
}

export function emptyMetrics(): DashboardMetrics {
  return {
    total_orders: 0,
    orders_today: 0,
    pending_orders: 0,
    confirmed_orders: 0,
    preparing_orders: 0,
    ready_orders: 0,
    delivered_orders: 0,
    cancelled_orders: 0,
    total_kg: 0,
    total_order_value: 0,
    total_paid: 0,
    total_remaining: 0,
  };
}

export function isStorageBackedImage(path: string | null | undefined): boolean {
  return isStoragePath(path);
}
