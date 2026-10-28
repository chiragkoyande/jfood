import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  ClipboardList,
  Plus,
  SearchX,
  Truck,
} from "lucide-react";
import {
  getOrders,
  getProducts,
  isOrderStatus,
  isPaymentStatus,
} from "@/lib/data";
import { requireProfile } from "@/lib/auth/server";
import { first, formatDate, formatDateShort, deliveryLabel, resolveDateRange } from "@/lib/dates";
import { PageHeader } from "@/components/ui/page-header";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DateRangeFilter } from "@/components/date-range-filter";
import { OrderFilterBar } from "@/components/orders/order-filter-bar";
import { OrderStatusSelect } from "@/components/orders/order-status-select";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { OrderStatusBadge, PaymentBadge } from "@/components/ui/badge";
import {
  displayPhone,
  formatINR,
  formatKg,
  truncate,
} from "@/lib/utils";
import type { OrderListItem } from "@/types";

export const metadata: Metadata = {
  title: "All orders",
};

export const dynamic = "force-dynamic";

const DELIVERY_TONE: Record<string, string> = {
  muted: "text-brown-700/55",
  urgent: "text-amber-700",
  today: "text-emerald-700",
  late: "text-red-700",
};

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireProfile();
  const params = await searchParams;
  const range = resolveDateRange(params, "all");
  const q = first(params.q) ?? "";
  const status = isOrderStatus(first(params.status))
    ? first(params.status)
    : undefined;
  const payment = isPaymentStatus(first(params.payment))
    ? first(params.payment)
    : undefined;
  const product = first(params.product);
  const page = Math.max(1, Number(first(params.page)) || 1);

  const [{ orders, count, pageCount }, products] = await Promise.all([
    getOrders({
      search: q,
      status,
      paymentStatus: payment,
      productId: product,
      from: range.from ?? undefined,
      to: range.to ?? undefined,
      page,
    }),
    getProducts({ includeInactive: true }),
  ]);

  const filterKey = [
    q,
    status ?? "",
    payment ?? "",
    product ?? "",
    range.key,
    range.from ?? "",
    range.to ?? "",
    page,
  ].join("|");

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Sales ledger"
        title="All orders"
        description="Search every order, follow production status and keep payment records up to date."
        actions={
          <div className="hidden sm:block">
            <Link
              href="/orders/new"
              className={buttonClasses({ variant: "primary" })}
            >
              <Plus className="size-4" /> New order
            </Link>
          </div>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <DateRangeFilter defaultKey="all" />
        <p className="text-[0.88rem] text-brown-700/50">
          <span className="font-semibold text-brown-800">
            {count.toLocaleString("en-IN")}
          </span>{" "}
          {count === 1 ? "order" : "orders"} · {range.label}
        </p>
      </div>

      <OrderFilterBar
        key={filterKey}
        products={products.map((item) => ({
          id: item.id,
          name: item.name,
        }))}
      />

      <Card className="overflow-hidden">
        {orders.length === 0 ? (
          <EmptyState
            icon={
              q || status || payment || product ? (
                <SearchX className="size-6" />
              ) : (
                <ClipboardList className="size-6" />
              )
            }
            title={
              q || status || payment || product
                ? "No orders match these filters"
                : "No orders in this period"
            }
            description={
              q || status || payment || product
                ? "Try a different search, status or date range."
                : "Create the first order to start tracking production and payments."
            }
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Link
                  href="/orders/new"
                  className={buttonClasses({ variant: "primary", size: "sm" })}
                >
                  <Plus className="size-3.5" /> Create order
                </Link>
                {q || status || payment || product || range.key !== "all" ? (
                  <Link
                    href="/orders"
                    className={buttonClasses({
                      variant: "outline",
                      size: "sm",
                    })}
                  >
                    Clear filters
                  </Link>
                ) : null}
              </div>
            }
          />
        ) : (
          <>
            <div className="hidden overflow-x-auto lg:block">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Order</th>
                    <th scope="col">Client</th>
                    <th scope="col">Items</th>
                    <th scope="col">Delivery</th>
                    <th scope="col" className="text-right">
                      Amount
                    </th>
                    <th scope="col">Status</th>
                    <th scope="col">Payment</th>
                    <th scope="col" className="text-right">
                      <span className="sr-only">Open</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <OrderTableRow key={order.id} order={order} />
                  ))}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-cream-200 lg:hidden">
              {orders.map((order) => (
                <OrderMobileCard key={order.id} order={order} />
              ))}
            </div>
          </>
        )}
      </Card>

      {orders.length > 0 ? (
        <Pagination
          page={page}
          pageCount={pageCount}
          total={count}
          label="orders"
        />
      ) : null}
    </div>
  );
}

function OrderTableRow({ order }: { order: OrderListItem }) {
  const delivery = deliveryLabel(order.delivery_date, order.status);

  return (
    <tr>
      <td>
        <Link
          href={`/orders/${order.id}`}
          className="whitespace-nowrap font-mono text-[0.82rem] font-medium text-maroon-800 hover:underline"
        >
          {order.order_number}
        </Link>
        <p className="mt-0.5 text-[0.8rem] text-brown-700/45">
          {formatDate(order.order_date)}
        </p>
      </td>
      <td>
        <Link
          href={`/customers/${order.customer_id}`}
          className="font-medium text-brown-900 hover:text-maroon-800 hover:underline"
        >
          {order.customer_name}
        </Link>
        <p className="mt-0.5 text-[0.8rem] text-brown-700/45">
          {displayPhone(order.customer_mobile)}
        </p>
      </td>
      <td>
        <p
          className="max-w-[15rem] text-[0.92rem] leading-snug text-brown-800"
          title={order.product_names}
        >
          {order.product_names
            ? truncate(order.product_names, 46)
            : "No items"}
        </p>
        <p className="mt-0.5 text-[0.8rem] text-brown-700/45">
          {order.item_count} {order.item_count === 1 ? "item" : "items"} ·{" "}
          {formatKg(order.total_kg)}
        </p>
      </td>
      <td>
        <p className={`text-[0.92rem] font-medium ${DELIVERY_TONE[delivery.tone]}`}>
          {delivery.text}
        </p>
        <p className="mt-0.5 text-[0.78rem] text-brown-700/40">
          {delivery.text === "Overdue"
            ? formatDate(order.delivery_date)
            : "Promised"}
        </p>
      </td>
      <td className="text-right">
        <p className="font-mono text-[0.94rem] font-semibold tabular-nums text-maroon-900">
          {formatINR(order.total)}
        </p>
        <p
          className={`mt-0.5 whitespace-nowrap text-[0.78rem] font-medium tabular-nums ${
            Number(order.remaining_amount) > 0
              ? "text-red-700"
              : "text-emerald-700"
          }`}
        >
          {Number(order.remaining_amount) > 0
            ? `${formatINR(order.remaining_amount)} due`
            : "Fully paid"}
        </p>
      </td>
      <td>
        <OrderStatusSelect
          orderId={order.id}
          status={order.status}
          compact
          className="min-w-[8rem]"
        />
      </td>
      <td>
        <PaymentBadge status={order.payment_status} />
      </td>
      <td className="text-right">
        <Link
          href={`/orders/${order.id}`}
          className="inline-flex size-8 items-center justify-center rounded-lg border border-gold-500/25 bg-white/80 text-maroon-700 transition hover:border-gold-500/50 hover:bg-gold-50"
          aria-label={`Open order ${order.order_number}`}
        >
          <ArrowRight className="size-3.5" />
        </Link>
      </td>
    </tr>
  );
}

function OrderMobileCard({ order }: { order: OrderListItem }) {
  const delivery = deliveryLabel(order.delivery_date, order.status);

  return (
    <article className="px-4 py-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <Link
            href={`/orders/${order.id}`}
            className="whitespace-nowrap font-mono text-[0.85rem] font-medium text-maroon-800 hover:underline"
          >
            {order.order_number}
          </Link>
          <p className="text-[0.8rem] text-brown-700/45">
            {formatDate(order.order_date)} · {order.item_count}{" "}
            {order.item_count === 1 ? "item" : "items"}
          </p>
        </div>
        <OrderStatusBadge status={order.status} />
      </div>

      <div className="mt-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link
            href={`/customers/${order.customer_id}`}
            className="block truncate text-sm font-semibold text-brown-900 hover:text-maroon-800"
          >
            {order.customer_name}
          </Link>
          <p className="text-[0.88rem] text-brown-700/50">
            {displayPhone(order.customer_mobile)}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-mono text-base font-semibold tabular-nums text-maroon-900">
            {formatINR(order.total)}
          </p>
          <PaymentBadge status={order.payment_status} className="mt-1" />
        </div>
      </div>

      <p className="mt-2 line-clamp-2 text-[0.88rem] leading-relaxed text-brown-700/65">
        {order.product_names || "No items"} · {formatKg(order.total_kg)}
      </p>

      <div className="mt-3 grid grid-cols-2 gap-2 rounded-lg border border-cream-200 bg-cream-50/70 px-3 py-2">
        <div>
          <p className="flex items-center gap-1 text-[0.75rem] font-medium text-brown-700/45">
            <Truck className="size-2.5" /> Delivery
          </p>
          <p
            className={`mt-0.5 text-[0.88rem] font-semibold ${
              DELIVERY_TONE[delivery.tone]
            }`}
          >
            {delivery.text === "Overdue"
              ? `Overdue · ${formatDateShort(order.delivery_date)}`
              : delivery.text === "Due today"
                ? "Due today"
                : formatDate(order.delivery_date)}
          </p>
        </div>
        <div className="text-right">
          <p className="flex items-center justify-end gap-1 text-[0.75rem] font-medium text-brown-700/45">
            <CalendarDays className="size-2.5" /> Balance
          </p>
          <p
            className={`mt-0.5 text-[0.88rem] font-semibold tabular-nums ${
              Number(order.remaining_amount) > 0
                ? "text-red-700"
                : "text-emerald-700"
            }`}
          >
            {Number(order.remaining_amount) > 0
              ? formatINR(order.remaining_amount)
              : "Paid"}
          </p>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <OrderStatusSelect
          orderId={order.id}
          status={order.status}
          compact
          className="min-w-[8.5rem]"
        />
        <Link
          href={`/orders/${order.id}`}
          className="inline-flex min-h-8 items-center gap-1 rounded-lg px-2 text-[0.88rem] font-semibold text-maroon-700 hover:bg-cream-100"
        >
          Open order <ArrowRight className="size-3" />
        </Link>
      </div>
    </article>
  );
}
