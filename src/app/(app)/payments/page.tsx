import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  IndianRupee,
  ReceiptText,
  Wallet,
} from "lucide-react";
import { getPaymentLedger } from "@/lib/data";
import { requireProfile } from "@/lib/auth/server";
import { formatDate, formatDateTime, todayISO } from "@/lib/dates";
import { PageHeader } from "@/components/ui/page-header";
import { buttonClasses } from "@/components/ui/button";
import { StatCard } from "@/components/ui/stat-card";
import { EmptyState } from "@/components/ui/empty-state";
import { PaymentBadge } from "@/components/ui/badge";
import { PaymentUpdateDialog } from "@/components/orders/payment-update-dialog";
import { OrderStatusSelect } from "@/components/orders/order-status-select";
import { cn, formatINR, formatKg, displayPhone } from "@/lib/utils";
import type { OrderListItem } from "@/types";

export const metadata: Metadata = {
  title: "Payments",
};

export const dynamic = "force-dynamic";

function daysPast(date: string, today: string) {
  const a = Date.parse(`${date}T00:00:00Z`);
  const b = Date.parse(`${today}T00:00:00Z`);
  return Math.max(0, Math.round((b - a) / 86_400_000));
}

export default async function PaymentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireProfile();
  const params = await searchParams;
  const viewParam = Array.isArray(params.view) ? params.view[0] : params.view;
  const view =
    viewParam === "overdue" || viewParam === "delivered" ? viewParam : "all";

  const today = todayISO();
  const ledger = await getPaymentLedger();
  const overdueOrders = ledger.openOrders.filter(
    (order) => order.delivery_date < today,
  );
  const deliveredUnpaid = ledger.openOrders.filter(
    (order) => order.status === "delivered",
  );

  const rows =
    view === "overdue"
      ? overdueOrders
      : view === "delivered"
        ? deliveredUnpaid
        : ledger.openOrders;

  const collectionRate =
    ledger.totalBilled > 0
      ? Math.round((ledger.totalCollected / ledger.totalBilled) * 100)
      : 0;

  const filters = [
    { key: "all", label: "All open", count: ledger.openOrders.length },
    { key: "overdue", label: "Past delivery", count: overdueOrders.length },
    { key: "delivered", label: "Delivered unpaid", count: deliveredUnpaid.length },
  ] as const;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Money ledger"
        title="Payments & dues"
        description="Every rupee still owed, oldest delivery first, with the payment record beside it."
        actions={
          <>
            <Link
              href="/orders"
              className={buttonClasses({ variant: "outline", size: "md" })}
            >
              <ReceiptText className="size-4" /> All orders
            </Link>
            <Link
              href="/reports"
              className={buttonClasses({ variant: "secondary", size: "md" })}
            >
              Reports <ArrowRight className="size-4" />
            </Link>
          </>
        }
      />

      <section
        aria-label="Payment summary"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        <StatCard
          label="Outstanding"
          value={formatINR(ledger.totalOutstanding)}
          sub={`${ledger.openOrderCount} open ${
            ledger.openOrderCount === 1 ? "order" : "orders"
          }`}
          icon={Wallet}
          tone="maroon"
        />
        <StatCard
          label="Past delivery"
          value={formatINR(ledger.totalOverdue)}
          sub={
            overdueOrders.length > 0
              ? `${overdueOrders.length} ${
                  overdueOrders.length === 1 ? "order" : "orders"
                } to chase`
              : "Nothing overdue"
          }
          icon={AlertTriangle}
          tone={ledger.totalOverdue > 0 ? "red" : "default"}
        />
        <StatCard
          label="Collected"
          value={formatINR(ledger.totalCollected)}
          sub={`${collectionRate}% of billed value`}
          icon={CheckCircle2}
          tone="green"
        />
        <StatCard
          label="Billed"
          value={formatINR(ledger.totalBilled)}
          sub="Across non-cancelled orders"
          icon={IndianRupee}
          tone="gold"
        />
      </section>

      <section aria-labelledby="open-dues-heading">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 font-mono text-[0.9rem] font-medium text-gold-700">
              <span>01</span>
              <span className="h-px w-5 bg-gold-500/60" aria-hidden="true" />
              <span>Open balances</span>
            </p>
            <h2
              id="open-dues-heading"
              className="mt-1 font-display text-[1.55rem] font-medium leading-tight text-maroon-900"
            >
              Who still owes what
            </h2>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {filters.map((filter) => (
              <Link
                key={filter.key}
                href={
                  filter.key === "all"
                    ? "/payments"
                    : `/payments?view=${filter.key}`
                }
                aria-current={view === filter.key ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-9 items-center gap-1.5 rounded-md border px-3 text-[0.88rem] font-medium transition-colors",
                  view === filter.key
                    ? "border-maroon-800 bg-maroon-800 text-cream-50"
                    : "border-maroon-900/15 bg-cream-50/60 text-brown-700 hover:border-maroon-900/30",
                )}
              >
                {filter.label}
                <span
                  className={cn(
                    "font-mono text-[0.82rem]",
                    view === filter.key
                      ? "text-gold-200/80"
                      : "text-brown-700/45",
                  )}
                >
                  {filter.count}
                </span>
              </Link>
            ))}
          </div>
        </div>

        <div className="paper-panel mt-3 overflow-hidden">
          {rows.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="size-6" />}
              title={
                view === "overdue"
                  ? "Nothing past its delivery date"
                  : view === "delivered"
                    ? "No delivered orders awaiting payment"
                    : "Every order is settled"
              }
              description="Payment status is derived from the recorded amounts, so settled orders leave this list automatically."
              action={
                <Link
                  href="/orders/new"
                  className={buttonClasses({ variant: "secondary", size: "sm" })}
                >
                  Book a new order
                </Link>
              }
            />
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Client</th>
                      <th>Delivery</th>
                      <th className="text-right">Order</th>
                      <th className="text-right">Paid</th>
                      <th className="text-right">Balance</th>
                      <th>Status</th>
                      <th className="text-right">
                        <span className="sr-only">Record payment</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((order) => {
                      const late =
                        order.status !== "delivered" &&
                        order.delivery_date < today;
                      return (
                        <tr key={order.id}>
                          <td>
                            <Link
                              href={`/orders/${order.id}`}
                              className="font-medium text-brown-900 hover:text-maroon-800 hover:underline"
                            >
                              {order.customer_name}
                            </Link>
                            <p className="font-mono text-[0.8rem] text-brown-700/45">
                              {order.order_number} ·{" "}
                              {displayPhone(order.customer_mobile)}
                            </p>
                          </td>
                          <td>
                            <span className={late ? "text-red-700" : ""}>
                              {formatDate(order.delivery_date)}
                            </span>
                            <p className="text-[0.8rem] text-brown-700/45">
                              {late
                                ? `${daysPast(order.delivery_date, today)} ${
                                    daysPast(order.delivery_date, today) === 1
                                      ? "day"
                                      : "days"
                                  } late`
                                : `${formatKg(order.total_kg)} · ${
                                    order.item_count
                                  } ${
                                    order.item_count === 1 ? "item" : "items"
                                  }`}
                            </p>
                          </td>
                          <td className="text-right font-mono tabular-nums">
                            {formatINR(order.total)}
                          </td>
                          <td className="text-right font-mono tabular-nums text-leaf-600">
                            {formatINR(order.paid_amount)}
                          </td>
                          <td className="text-right font-mono font-semibold tabular-nums text-red-800">
                            {formatINR(order.remaining_amount)}
                          </td>
                          <td>
                            <div className="flex flex-col gap-1.5">
                              <PaymentBadge status={order.payment_status} />
                              <span className="text-[0.8rem] text-brown-700/50">
                                {order.status === "delivered"
                                  ? "Delivered"
                                  : "In kitchen"}
                              </span>
                            </div>
                          </td>
                          <td className="text-right">
                            <PaymentUpdateDialog
                              orderId={order.id}
                              orderNumber={order.order_number}
                              subtotal={Number(order.subtotal)}
                              discount={Number(order.discount)}
                              paidAmount={Number(order.paid_amount)}
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <ul className="divide-y divide-maroon-900/10 md:hidden">
                {rows.map((order) => (
                  <PaymentMobileRow
                    key={order.id}
                    order={order}
                    today={today}
                  />
                ))}
              </ul>
            </>
          )}
        </div>
      </section>

      <section aria-labelledby="recent-payments-heading">
        <div>
          <p className="flex items-center gap-2 font-mono text-[0.9rem] font-medium text-gold-700">
            <span>02</span>
            <span className="h-px w-5 bg-gold-500/60" aria-hidden="true" />
            <span>Receipts</span>
          </p>
          <h2
            id="recent-payments-heading"
            className="mt-1 font-display text-[1.55rem] font-medium leading-tight text-maroon-900"
          >
            Recent payment entries
          </h2>
          <p className="mt-1 max-w-2xl text-[0.92rem] leading-relaxed text-brown-700/65">
            Payments recorded from the order screen. Entries appear here from
            the moment the ledger feature was enabled; earlier receipts keep
            their amounts on the order itself.
          </p>
        </div>

        <div className="paper-panel mt-3 overflow-hidden">
          {ledger.recentPayments.length === 0 ? (
            <EmptyState
              icon={<Wallet className="size-6" />}
              title="No payment entries yet"
              description="Update a payment on any order and the entry will be stamped here."
              action={
                <Link
                  href="/orders"
                  className={buttonClasses({ variant: "secondary", size: "sm" })}
                >
                  Open orders
                </Link>
              }
            />
          ) : (
            <ul className="divide-y divide-maroon-900/10">
              {ledger.recentPayments.map((entry) => (
                <li
                  key={entry.id}
                  className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-3 sm:px-5"
                >
                  <div className="min-w-0">
                    <p className="text-[0.95rem] font-medium text-brown-900">
                      {entry.customer_name}{" "}
                      <span className="font-normal text-brown-700/55">
                        · {entry.order_number}
                      </span>
                    </p>
                    <p className="text-[0.85rem] text-brown-700/60">
                      {entry.detail ?? entry.summary}
                      {entry.actor_name ? ` · by ${entry.actor_name}` : ""}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="font-mono text-[0.8rem] text-brown-700/45">
                      {formatDateTime(entry.created_at)}
                    </p>
                    <Link
                      href={`/orders/${entry.order_id}`}
                      className="text-[0.85rem] font-medium text-maroon-800 hover:underline"
                    >
                      Open
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}

function PaymentMobileRow({
  order,
  today,
}: {
  order: OrderListItem;
  today: string;
}) {
  const late = order.status !== "delivered" && order.delivery_date < today;

  return (
    <li className="px-4 py-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link
            href={`/orders/${order.id}`}
            className="block truncate text-[0.98rem] font-medium text-brown-900 hover:text-maroon-800"
          >
            {order.customer_name}
          </Link>
          <p className="font-mono text-[0.78rem] text-brown-700/45">
            {order.order_number}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-mono text-[0.95rem] font-semibold text-red-800">
            {formatINR(order.remaining_amount)}
          </p>
          <p className="text-[0.78rem] text-brown-700/45">balance</p>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.85rem] text-brown-700/60">
        <span className={late ? "font-medium text-red-700" : ""}>
          {formatDate(order.delivery_date)}
          {late
            ? ` · ${daysPast(order.delivery_date, today)}d late`
            : ""}
        </span>
        <span>·</span>
        <span>{formatINR(order.total)} total</span>
        <span>·</span>
        <span>{formatINR(order.paid_amount)} paid</span>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-maroon-900/10 pt-2.5">
        <div className="flex items-center gap-2">
          <PaymentBadge status={order.payment_status} />
          <OrderStatusSelect
            orderId={order.id}
            status={order.status}
            compact
          />
        </div>
        <PaymentUpdateDialog
          orderId={order.id}
          orderNumber={order.order_number}
          subtotal={Number(order.subtotal)}
          discount={Number(order.discount)}
          paidAmount={Number(order.paid_amount)}
        />
      </div>
    </li>
  );
}
