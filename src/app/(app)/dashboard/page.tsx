import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  CalendarClock,
  CalendarDays,
  ClipboardList,
  IndianRupee,
  Package,
  Plus,
  Scale,
  Truck,
  WalletCards,
} from "lucide-react";
import {
  formatDate,
  formatDateTime,
  resolveDateRange,
  todayISO,
  todayLong,
} from "@/lib/dates";
import { getDashboardData } from "@/lib/data";
import { requireProfile } from "@/lib/auth/server";
import { ORDER_STATUSES, ORDER_STATUS_META } from "@/lib/constants";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { StatCard } from "@/components/ui/stat-card";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { DateRangeFilter } from "@/components/date-range-filter";
import { ProductReportTable } from "@/components/reports/product-report-table";
import { EmptyState } from "@/components/ui/empty-state";
import { OrderStatusBadge } from "@/components/ui/badge";
import { formatINR, formatKg, getInitials } from "@/lib/utils";
import type { OrderListItem } from "@/types";

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireProfile();
  const params = await searchParams;
  const range = resolveDateRange(params, "month");
  const { metrics, report, recentOrders, upcomingOrders } =
    await getDashboardData(range);

  const rangeQuery = new URLSearchParams();
  rangeQuery.set("range", range.key);
  if (range.from) rangeQuery.set("from", range.from);
  if (range.to) rangeQuery.set("to", range.to);

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        eyebrow="Order control room"
        title="Namaskar, Jagruti Foods"
        description={`A clear view of orders, preparation and payments. ${todayLong()}.`}
        actions={
          <>
            <Link
              href="/orders"
              className={buttonClasses({ variant: "outline", size: "md" })}
            >
              <ClipboardList className="size-4" /> All orders
            </Link>
            <Link
              href="/orders/new"
              className={buttonClasses({ variant: "primary", size: "md" })}
            >
              <Plus className="size-4" /> Create New Order
            </Link>
          </>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <DateRangeFilter defaultKey="month" />
          <span className="rounded-full border border-gold-500/25 bg-white/60 px-2.5 py-1 text-[0.66rem] font-medium text-brown-700/60">
            {range.key === "all" ? "All time" : range.label}
          </span>
        </div>
        <p className="text-[0.68rem] text-brown-700/50">
          Live figures from Neon Postgres · {formatDate(todayISO())}
        </p>
      </div>

      <section
        aria-label="Key figures"
        className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6"
      >
        <StatCard
          label="Total orders"
          value={metrics.total_orders.toLocaleString("en-IN")}
          sub="In selected period"
          icon={ClipboardList}
          tone="maroon"
        />
        <StatCard
          label="Received today"
          value={metrics.orders_today.toLocaleString("en-IN")}
          sub="New orders today"
          icon={CalendarDays}
          tone="gold"
        />
        <StatCard
          label="Total kilograms"
          value={formatKg(metrics.total_kg)}
          sub="Excludes cancelled"
          icon={Scale}
        />
        <StatCard
          label="Total order value"
          value={formatINR(metrics.total_order_value)}
          sub="Excludes cancelled"
          icon={IndianRupee}
          tone="maroon"
        />
        <StatCard
          label="Total paid"
          value={formatINR(metrics.total_paid)}
          sub="Collected so far"
          icon={Banknote}
          tone="green"
        />
        <StatCard
          label="Balance due"
          value={formatINR(metrics.total_remaining)}
          sub="To collect"
          icon={WalletCards}
          tone={metrics.total_remaining > 0 ? "red" : "green"}
        />
      </section>

      <section aria-labelledby="pipeline-heading">
        <div className="mb-2.5 flex items-end justify-between gap-3">
          <div>
            <h2
              id="pipeline-heading"
              className="font-display text-lg font-semibold text-maroon-900"
            >
              Production pipeline
            </h2>
            <p className="text-[0.7rem] text-brown-700/55">
              Every order status in the selected period
            </p>
          </div>
          <Link
            href={`/orders?${rangeQuery.toString()}`}
            className="text-[0.7rem] font-semibold text-maroon-700 hover:text-maroon-900 hover:underline"
          >
            Open orders
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-6">
          {ORDER_STATUSES.map((status) => {
            const meta = ORDER_STATUS_META[status];
            const count = metrics[
              `${status}_orders` as keyof typeof metrics
            ] as number;
            const paramsForStatus = new URLSearchParams(rangeQuery);
            paramsForStatus.set("status", status);
            return (
              <Link
                key={status}
                href={`/orders?${paramsForStatus.toString()}`}
                className="group flex items-center gap-3 rounded-xl border border-gold-500/15 bg-white/75 px-3.5 py-3 shadow-sm transition hover:-translate-y-0.5 hover:border-gold-500/35 hover:bg-white"
              >
                <span
                  className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${meta.className}`}
                >
                  <span className={`size-2 rounded-full ${meta.dot}`} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[0.62rem] font-bold uppercase tracking-wide text-brown-700/55">
                    {meta.label}
                  </p>
                  <p className="font-display text-xl font-semibold leading-tight text-maroon-900">
                    {count}
                  </p>
                </div>
                <ArrowRight className="size-3.5 text-gold-500/0 transition group-hover:text-gold-500" />
              </Link>
            );
          })}
        </div>
      </section>

      <Card className="overflow-hidden">
        <CardHeader
          title="Item-wise summary"
          description="Quantities and sales by product. Cancelled quantities are shown separately and excluded from sales."
          icon={<Package className="size-4" />}
          action={
            <Link
              href="/reports"
              className={buttonClasses({ variant: "secondary", size: "sm" })}
            >
              Full reports <ArrowRight className="size-3.5" />
            </Link>
          }
        />
        <ProductReportTable rows={report} showImage emptyAction={
          <Link
            href="/products"
            className={buttonClasses({ variant: "primary", size: "sm" })}
          >
            Manage products
          </Link>
        } />
      </Card>

      <div className="grid gap-4 xl:grid-cols-[1.35fr_1fr]">
        <Card className="overflow-hidden">
          <CardHeader
            title="Recent orders"
            description="Latest orders received in this period"
            icon={<ClipboardList className="size-4" />}
            action={
              <Link
                href="/orders"
                className="text-[0.7rem] font-semibold text-maroon-700 hover:underline"
              >
                View all
              </Link>
            }
          />
          {recentOrders.length === 0 ? (
            <EmptyState
              icon={<ClipboardList className="size-6" />}
              title="No orders in this period"
              description="Create a quick order or widen the date filter."
              action={
                <Link
                  href="/orders/new"
                  className={buttonClasses({ variant: "primary", size: "sm" })}
                >
                  <Plus className="size-3.5" /> Create order
                </Link>
              }
            />
          ) : (
            <div className="divide-y divide-cream-200">
              {recentOrders.map((order) => (
                <Link
                  key={order.id}
                  href={`/orders/${order.id}`}
                  className="flex items-center gap-3 px-4 py-3 transition hover:bg-gold-50/50 sm:px-5"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-gold-500/20 bg-cream-100 font-display text-xs font-semibold text-maroon-800">
                    {getInitials(order.customer_name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-semibold text-maroon-900">
                        {order.customer_name}
                      </p>
                      <span className="text-[0.64rem] font-medium text-brown-700/45">
                        {order.order_number}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[0.68rem] text-brown-700/55">
                      {order.product_names || "No items"} · {formatKg(order.total_kg)}
                    </p>
                  </div>
                  <div className="hidden shrink-0 text-right sm:block">
                    <p className="text-sm font-semibold tabular-nums text-maroon-900">
                      {formatINR(order.total)}
                    </p>
                    <p className="text-[0.62rem] text-brown-700/45">
                      {formatDate(order.order_date)}
                    </p>
                  </div>
                  <OrderStatusBadge status={order.status} className="shrink-0" />
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card className="overflow-hidden">
          <CardHeader
            title="Upcoming deliveries"
            description="Orders due today or later"
            icon={<Truck className="size-4" />}
          />
          {upcomingOrders.length === 0 ? (
            <EmptyState
              icon={<CalendarClock className="size-6" />}
              title="Nothing due"
              description="No active orders have an upcoming delivery date."
            />
          ) : (
            <div className="divide-y divide-cream-200">
              {upcomingOrders.map((order) => (
                <UpcomingRow key={order.id} order={order} />
              ))}
            </div>
          )}
          <CardBody className="border-t border-cream-200/80 bg-cream-100/40 py-3">
            <p className="text-[0.66rem] leading-relaxed text-brown-700/55">
              Delivery dates come from each order. Update an order&apos;s status as
              it moves through the kitchen.
            </p>
          </CardBody>
        </Card>
      </div>

      <p className="pb-2 text-center text-[0.65rem] text-brown-700/35">
        Dashboard refreshed {formatDateTime(new Date().toISOString())} · values
        are calculated securely in the database
      </p>
    </div>
  );
}

function UpcomingRow({ order }: { order: OrderListItem }) {
  return (
    <Link
      href={`/orders/${order.id}`}
      className="flex items-center gap-3 px-4 py-3 transition hover:bg-gold-50/50 sm:px-5"
    >
      <div className="w-12 shrink-0 rounded-lg border border-gold-500/25 bg-gold-50 px-1 py-1.5 text-center">
        <p className="text-[0.58rem] font-bold uppercase tracking-wide text-gold-700">
          {new Date(`${order.delivery_date}T00:00:00`).toLocaleDateString(
            "en-IN",
            { month: "short" },
          )}
        </p>
        <p className="font-display text-lg font-semibold leading-none text-maroon-900">
          {order.delivery_date.slice(8, 10)}
        </p>
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-maroon-900">
          {order.customer_name}
        </p>
        <p className="text-[0.66rem] text-brown-700/55">
          {order.item_count} {order.item_count === 1 ? "item" : "items"} ·{" "}
          {formatKg(order.total_kg)}
        </p>
      </div>
      <OrderStatusBadge status={order.status} className="shrink-0" />
    </Link>
  );
}
