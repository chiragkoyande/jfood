import Link from "next/link";
import { ArrowRight, ClipboardList, Inbox, Plus } from "lucide-react";
import {
  addDaysISO,
  formatDateShort,
  resolveDateRange,
  todayISO,
} from "@/lib/dates";
import {
  getDashboardData,
  getNewOrderRequestCount,
  getTodayBoard,
} from "@/lib/data";
import { requireProfile } from "@/lib/auth/server";
import {
  ORDER_STATUSES,
  ORDER_STATUS_META,
  productNameMr,
} from "@/lib/constants";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { Card } from "@/components/ui/card";
import { ProductReportTable } from "@/components/reports/product-report-table";
import { EmptyState } from "@/components/ui/empty-state";
import { OrderStatusBadge } from "@/components/ui/badge";
import {
  displayPhone,
  formatINR,
  formatKg,
  getInitials,
  truncate,
} from "@/lib/utils";
import type { OrderListItem } from "@/types";

export const dynamic = "force-dynamic";

const IST = "Asia/Kolkata";

function todayEyebrow() {
  const parts = new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: IST,
  }).formatToParts(new Date());
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? "";
  return `Today · ${part("weekday")} ${part("day")} ${part("month")}`;
}

function productionLabel(date: string | null, today: string) {
  if (!date) return "No batch scheduled";
  const tomorrow = addDaysISO(today, 1);
  if (date === today) return `Today · ${formatDateShort(date)}`;
  if (date === tomorrow) return `Tomorrow · ${formatDateShort(date)}`;
  return `Next batch · ${formatDateShort(date)}`;
}

export default async function DashboardPage() {
  await requireProfile();
  const today = todayISO();
  const monthRange = resolveDateRange({}, "month");

  const [board, { metrics, report, recentOrders }, newRequestCount] =
    await Promise.all([
      getTodayBoard(today),
      getDashboardData(monthRange),
      getNewOrderRequestCount(),
    ]);

  const activeOrders =
    metrics.pending_orders +
    metrics.confirmed_orders +
    metrics.preparing_orders +
    metrics.ready_orders;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow={todayEyebrow()}
        title="The kitchen ledger"
        description="What has to be cooked, what leaves the kitchen next, and what is still owed."
        actions={
          <div className="hidden flex-wrap items-center gap-2 sm:flex">
            <Link
              href="/orders"
              className={buttonClasses({ variant: "secondary", size: "md" })}
            >
              <ClipboardList className="size-4" /> All orders
            </Link>
            <Link
              href="/orders/new"
              className={buttonClasses({ variant: "primary", size: "md" })}
            >
              <Plus className="size-4" /> New order
            </Link>
          </div>
        }
      />

      {newRequestCount > 0 ? (
        <Link
          href="/inbox"
          className="flex flex-wrap items-center justify-between gap-3 border-l-2 border-gold-500 bg-gold-50/70 px-4 py-3 text-[0.92rem] text-brown-800 transition hover:bg-gold-50"
        >
          <span className="flex items-center gap-2.5">
            <Inbox className="size-4 text-gold-700" />
            <span>
              <span className="font-semibold text-maroon-900">
                {newRequestCount} new online{" "}
                {newRequestCount === 1 ? "request" : "requests"}
              </span>{" "}
              waiting to be confirmed.
            </span>
          </span>
          <span className="inline-flex items-center gap-1 font-medium text-maroon-800">
            Review inbox <ArrowRight className="size-3.5" />
          </span>
        </Link>
      ) : null}

      {/* The one featured surface: money owed and the next batch. */}
      <section
        aria-label="Today at a glance"
        className="paper-panel overflow-hidden"
      >
        <div className="grid lg:grid-cols-[1.08fr_0.92fr]">
          <div className="p-5 sm:p-7 lg:p-8">
            <p className="text-[0.82rem] font-semibold text-gold-700">
              To collect
            </p>
            <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <p className="font-mono text-[2.6rem] font-medium leading-none tracking-[-0.055em] text-maroon-900 sm:text-[3.5rem]">
                {formatINR(board.metrics.total_remaining)}
              </p>
              <p className="text-[0.95rem] text-brown-700/80">
                across {activeOrders} open {activeOrders === 1 ? "order" : "orders"}
              </p>
            </div>

            <dl className="mt-7 grid grid-cols-3 gap-3 border-t border-maroon-900/12 pt-4">
              <div>
                <dt className="text-[0.92rem] text-brown-700/70">Order value</dt>
                <dd className="mt-1 font-mono text-[1.02rem] font-medium text-maroon-900">
                  {formatINR(board.metrics.total_order_value)}
                </dd>
              </div>
              <div>
                <dt className="text-[0.92rem] text-brown-700/70">Collected</dt>
                <dd className="mt-1 font-mono text-[1.02rem] font-medium text-leaf-600">
                  {formatINR(board.metrics.total_paid)}
                </dd>
              </div>
              <div>
                <dt className="text-[0.92rem] text-brown-700/70">Balance</dt>
                <dd className="mt-1 font-mono text-[1.02rem] font-medium text-red-900">
                  {formatINR(board.metrics.total_remaining)}
                </dd>
              </div>
            </dl>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
              <p className="text-[0.9rem] leading-relaxed text-brown-700/65">
                Booked today{" "}
                <span className="font-mono font-medium text-brown-900">
                  {formatINR(board.todayValue)}
                </span>{" "}
                across {board.metrics.orders_today}{" "}
                {board.metrics.orders_today === 1 ? "order" : "orders"}.
              </p>
              <Link
                href="/payments"
                className="inline-flex items-center gap-1 text-[0.9rem] font-medium text-maroon-800 underline decoration-gold-500/60 underline-offset-4 hover:text-maroon-900"
              >
                Payments ledger <ArrowRight className="size-3.5" />
              </Link>
            </div>
          </div>

          <div className="border-t border-maroon-900/12 bg-cream-50/70 p-5 sm:p-7 lg:border-l lg:border-t-0 lg:p-8">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-[0.82rem] font-semibold text-gold-700">
                Production
              </p>
              <p className="font-mono text-[0.9rem] text-brown-700/70">
                {productionLabel(board.productionDate, today)}
              </p>
            </div>

            {board.production.length > 0 ? (
              <>
                <ul className="mt-4">
                  {board.production.map((line) => {
                    const marathi = productNameMr(line.product_name);
                    return (
                      <li
                        key={line.product_name}
                        className="flex items-baseline justify-between gap-4 border-b border-maroon-900/10 py-2.5 last:border-b-0"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-[0.98rem] font-medium text-brown-900">
                            {line.product_name}
                          </p>
                          {marathi ? (
                            <p className="text-[0.9rem] leading-snug text-brown-700/55">
                              {marathi}
                            </p>
                          ) : null}
                        </div>
                        <p className="shrink-0 font-mono text-[0.95rem] font-medium text-maroon-900">
                          {formatKg(line.total_kg)}
                        </p>
                      </li>
                    );
                  })}
                </ul>
                <div className="mt-3 flex items-baseline justify-between gap-4">
                  <p className="text-[0.9rem] font-medium text-brown-800">
                    Total to prepare
                  </p>
                  <p className="font-mono text-[1.15rem] font-medium text-maroon-900">
                    {formatKg(board.productionKg)}
                  </p>
                </div>
                <Link
                  href="/production"
                  className="mt-3 inline-flex items-center gap-1 text-[0.9rem] font-medium text-maroon-800 underline decoration-gold-500/60 underline-offset-4 hover:text-maroon-900"
                >
                  Open the kitchen board <ArrowRight className="size-3.5" />
                </Link>
              </>
            ) : (
              <div className="mt-5">
                <p className="font-display text-[1.15rem] leading-snug text-brown-800">
                  Nothing on the preparation board yet.
                </p>
                <p className="mt-1.5 text-[0.92rem] leading-relaxed text-brown-700/65">
                  Orders with an upcoming delivery date will appear here the
                  moment they are booked.
                </p>
                <Link
                  href="/orders/new"
                  className="mt-4 inline-flex items-center gap-1.5 text-[0.9rem] font-medium text-maroon-800 underline decoration-gold-500/60 underline-offset-4 hover:text-maroon-900"
                >
                  Book the next order <ArrowRight className="size-3.5" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      <section aria-labelledby="deliveries-heading">
        <SectionHeading
          number="01"
          label="Deliveries"
          title="Next out of the kitchen"
          action={
            <Link
              href="/orders"
              className="text-[0.9rem] font-medium text-maroon-800 hover:text-maroon-900 hover:underline"
            >
              All orders <ArrowRight className="ml-0.5 inline size-3.5" />
            </Link>
          }
          id="deliveries-heading"
        />

        <div className="paper-panel mt-3 overflow-hidden">
          {board.deliveries.length === 0 ? (
            <EmptyState
              icon={<ClipboardList className="size-6" />}
              title="No upcoming deliveries"
              description="Active orders with a delivery date will be listed here."
              action={
                <Link
                  href="/orders/new"
                  className={buttonClasses({ variant: "primary", size: "sm" })}
                >
                  <Plus className="size-3.5" /> New order
                </Link>
              }
            />
          ) : (
            <ul className="divide-y divide-maroon-900/10">
              {board.deliveries.map((order) => (
                <DeliveryRow
                  key={order.id}
                  order={order}
                  today={today}
                />
              ))}
            </ul>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.5fr_0.85fr] xl:items-start">
        <section aria-labelledby="recent-heading" className="min-w-0">
          <SectionHeading
            number="02"
            label="Recent orders"
            title="The order book"
            id="recent-heading"
            action={
              <Link
                href="/orders"
                className="text-[0.9rem] font-medium text-maroon-800 hover:text-maroon-900 hover:underline"
              >
                View all <ArrowRight className="ml-0.5 inline size-3.5" />
              </Link>
            }
          />
          <div className="paper-panel mt-3 overflow-hidden">
            {recentOrders.length === 0 ? (
              <EmptyState
                icon={<ClipboardList className="size-6" />}
                title="No orders this month"
                description="Create the first order and it will appear in the ledger."
              />
            ) : (
              <ul className="divide-y divide-maroon-900/10">
                {recentOrders.map((order) => (
                  <RecentOrderRow key={order.id} order={order} />
                ))}
              </ul>
            )}
          </div>
        </section>

        <aside aria-labelledby="month-heading" className="min-w-0">
          <SectionHeading
            number="03"
            label="This month"
            title="At a glance"
            id="month-heading"
          />
          <div className="mt-3 border-t border-maroon-900/20 pt-4">
            <p className="font-mono text-[1.8rem] font-medium leading-none tracking-[-0.04em] text-maroon-900">
              {formatINR(metrics.total_order_value)}
            </p>
            <p className="mt-2 text-[0.9rem] text-brown-700/70">
              ordered across {metrics.total_orders}{" "}
              {metrics.total_orders === 1 ? "order" : "orders"} ·{" "}
              {formatKg(metrics.total_kg)}
            </p>

            <dl className="mt-5">
              {ORDER_STATUSES.map((status) => {
                const meta = ORDER_STATUS_META[status];
                const count = metrics[
                  `${status}_orders` as keyof typeof metrics
                ] as number;
                return (
                  <div
                    key={status}
                    className="flex items-baseline justify-between gap-4 border-b border-maroon-900/10 py-1.5 last:border-b-0"
                  >
                    <dt className="text-[0.9rem] text-brown-700">
                      {meta.label}
                    </dt>
                    <dd className="font-mono text-[0.9rem] tabular-nums text-maroon-900">
                      {count}
                    </dd>
                  </div>
                );
              })}
            </dl>

            <p className="mt-4 text-[0.8rem] leading-relaxed text-brown-700/55">
              Figures cover this calendar month and exclude cancelled orders
              from sales.
            </p>
          </div>
        </aside>
      </div>

      <section aria-labelledby="products-heading">
        <SectionHeading
          number="04"
          label="Product totals"
          title="What the month sold"
          id="products-heading"
          action={
            <Link
              href="/reports"
              className="text-[0.9rem] font-medium text-maroon-800 hover:text-maroon-900 hover:underline"
            >
              Full reports <ArrowRight className="ml-0.5 inline size-3.5" />
            </Link>
          }
        />
        <Card className="mt-3 overflow-hidden">
          <ProductReportTable
            rows={report}
            showImage
            emptyAction={
              <Link
                href="/products"
                className={buttonClasses({ variant: "primary", size: "sm" })}
              >
                Manage products
              </Link>
            }
          />
        </Card>
      </section>
    </div>
  );
}

function SectionHeading({
  number,
  label,
  title,
  action,
  id,
}: {
  number: string;
  label: string;
  title: string;
  action?: React.ReactNode;
  id: string;
}) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div>
        <p className="flex items-center gap-2 font-mono text-[0.9rem] font-medium text-gold-700">
          <span>{number}</span>
          <span className="h-px w-5 bg-gold-500/60" aria-hidden="true" />
          <span>{label}</span>
        </p>
        <h2
          id={id}
          className="mt-1 font-display text-[1.55rem] font-medium leading-tight text-maroon-900"
        >
          {title}
        </h2>
      </div>
      {action ? <div className="shrink-0 pb-1">{action}</div> : null}
    </div>
  );
}

function DeliveryRow({
  order,
  today,
}: {
  order: OrderListItem;
  today: string;
}) {
  const tomorrow = addDaysISO(today, 1);
  const relative =
    order.delivery_date === today
      ? "Today"
      : order.delivery_date === tomorrow
        ? "Tomorrow"
        : new Date(`${order.delivery_date}T12:00:00Z`).toLocaleDateString(
            "en-IN",
            { weekday: "short", timeZone: "UTC" },
          );
  const day = order.delivery_date.slice(8, 10);
  const month = new Date(`${order.delivery_date}T12:00:00Z`).toLocaleDateString(
    "en-IN",
    { month: "short", timeZone: "UTC" },
  );
  const due = Number(order.remaining_amount);

  return (
    <li>
      <Link
        href={`/orders/${order.id}`}
        className="grid grid-cols-[2.6rem_1fr_auto] items-center gap-x-3 gap-y-1 px-4 py-3 transition-colors hover:bg-cream-50 sm:grid-cols-[2.6rem_1fr_9rem_auto] sm:px-5"
      >
        <div className="row-span-2 self-stretch border-r border-maroon-900/12 pr-3 text-center sm:row-span-1 sm:self-center">
          <p className="font-mono text-[1.05rem] font-medium leading-none text-maroon-900">
            {day}
          </p>
          <p className="mt-0.5 text-[0.88rem] uppercase leading-none tracking-[0.08em] text-brown-700/55">
            {month}
          </p>
        </div>
        <div className="min-w-0">
          <p className="truncate text-[0.98rem] font-medium text-brown-900">
            {order.customer_name}
          </p>
          <p className="truncate text-[0.8rem] text-brown-700/60">
            {relative}
            {order.customer_address
              ? ` · ${truncate(order.customer_address, 38)}`
              : ""}
          </p>
        </div>
        <p className="hidden font-mono text-[0.8rem] text-brown-700/60 sm:block">
          {displayPhone(order.customer_mobile)}
        </p>
        <div className="text-right">
          <p className="font-mono text-[0.92rem] font-medium text-maroon-900">
            {formatINR(order.total)}
          </p>
          <p
            className={`text-[0.9rem] ${due > 0 ? "text-red-800" : "text-leaf-600"}`}
          >
            {due > 0 ? `${formatINR(due)} due` : "Paid"}
          </p>
        </div>
      </Link>
    </li>
  );
}

function RecentOrderRow({ order }: { order: OrderListItem }) {
  return (
    <li>
      <Link
        href={`/orders/${order.id}`}
        className="flex items-start gap-3 px-4 py-3.5 transition-colors hover:bg-cream-50 sm:items-center sm:px-5"
      >
        <span className="hidden size-9 shrink-0 items-center justify-center rounded-full border border-maroon-900/15 bg-cream-100 font-display text-[0.8rem] font-medium text-maroon-800 sm:flex">
          {getInitials(order.customer_name)}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <p className="truncate text-[0.92rem] font-medium text-brown-900">
              {order.customer_name}
            </p>
            <p className="whitespace-nowrap font-mono text-[0.78rem] text-brown-700/45">
              {order.order_number}
            </p>
          </div>
          <p className="truncate text-[0.8rem] text-brown-700/60">
            {order.product_names || "No items"} · {formatKg(order.total_kg)}
          </p>
          <p className="mt-1 font-mono text-[0.88rem] font-medium text-maroon-900 sm:hidden">
            {formatINR(order.total)}
          </p>
        </div>
        <div className="hidden shrink-0 text-right sm:block">
          <p className="font-mono text-[0.92rem] font-medium text-maroon-900">
            {formatINR(order.total)}
          </p>
          <p className="text-[0.9rem] text-brown-700/50">
            {formatDateShort(order.order_date)}
          </p>
        </div>
        <OrderStatusBadge status={order.status} className="shrink-0" />
      </Link>
    </li>
  );
}
