import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  ClipboardList,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Plus,
  ReceiptText,
  Repeat2,
  Scale,
  UserRound,
  Wallet,
} from "lucide-react";
import { getCustomer, getCustomerOrders, isUuid } from "@/lib/data";
import { requireProfile } from "@/lib/auth/server";
import { formatDate, formatDateTime } from "@/lib/dates";
import { PageHeader } from "@/components/ui/page-header";
import { buttonClasses } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { EmptyState } from "@/components/ui/empty-state";
import { OrderStatusBadge, PaymentBadge } from "@/components/ui/badge";
import { CustomerFormDialog } from "@/components/customers/customer-form-dialog";
import {
  displayPhone,
  formatINR,
  formatKg,
  getInitials,
  telHref,
  whatsappHref,
} from "@/lib/utils";
import type { LineItemSummary, OrderListItem } from "@/types";

export const metadata: Metadata = {
  title: "Customer profile",
};

export const dynamic = "force-dynamic";

export default async function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireProfile();
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const [customer, orders] = await Promise.all([
    getCustomer(id),
    getCustomerOrders(id),
  ]);

  if (!customer) notFound();

  const productTotals = summariseItems(orders);
  const activeOrders = orders.filter((order) =>
    ["pending", "confirmed", "preparing", "ready"].includes(order.status),
  );
  const whatsappMessage = `Namaste ${customer.name}, this is Jagruti Foods. Thank you for your orders with us. Do let us know if you would like to place another Faral order.`;
  const lastOrder = orders.find((order) => order.status !== "cancelled");

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Customer profile"
        title={customer.name}
        description={`${displayPhone(customer.mobile)} · Customer since ${formatDate(customer.created_at)}`}
        actions={
          <>
            <Link
              href="/customers"
              className={buttonClasses({ variant: "ghost", size: "md" })}
            >
              <ArrowLeft className="size-4" /> All customers
            </Link>
            {lastOrder ? (
              <Link
                href={`/orders/new?repeat=${lastOrder.id}`}
                className={`${buttonClasses({ variant: "secondary", size: "md" })} hidden md:inline-flex`}
              >
                <Repeat2 className="size-4" /> Repeat last order
              </Link>
            ) : null}
            <div className="hidden sm:block">
              <Link
                href={`/orders/new?customer=${customer.id}`}
                className={buttonClasses({ variant: "primary", size: "md" })}
              >
                <Plus className="size-4" /> New order
              </Link>
            </div>
            <CustomerFormDialog
              customer={{
                id: customer.id,
                name: customer.name,
                mobile: customer.mobile,
                whatsapp: customer.whatsapp,
                address: customer.address,
                notes: customer.notes,
              }}
              label="Edit customer"
              variant="secondary"
              size="md"
            />
          </>
        }
      />

      <section
        aria-label="Customer figures"
        className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5"
      >
        <StatCard
          label="Lifetime value"
          value={formatINR(customer.total_spent)}
          sub={`${customer.total_orders} ${customer.total_orders === 1 ? "order" : "orders"} placed`}
          icon={ReceiptText}
          tone="maroon"
        />
        <StatCard
          label="Balance due"
          value={formatINR(customer.total_remaining)}
          sub={customer.total_remaining > 0 ? "To collect" : "All settled"}
          icon={Wallet}
          tone={customer.total_remaining > 0 ? "red" : "green"}
        />
        <StatCard
          label="Total ordered"
          value={formatKg(customer.total_kg)}
          sub="Excludes cancelled orders"
          icon={Scale}
        />
        <StatCard
          label="Active orders"
          value={customer.active_orders.toLocaleString("en-IN")}
          sub={`${customer.delivered_orders} delivered`}
          icon={ClipboardList}
          tone="gold"
        />
        <StatCard
          label="Last order"
          value={customer.last_order_date ? formatDate(customer.last_order_date) : "—"}
          sub={
            customer.cancelled_orders > 0
              ? `${customer.cancelled_orders} cancelled`
              : "No cancellations"
          }
          icon={CalendarDays}
        />
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <div className="space-y-4">
          <Card className="overflow-hidden">
            <CardHeader
              title="Order history"
              description={`${orders.length} ${orders.length === 1 ? "order" : "orders"} recorded for this client, newest first.`}
              icon={<ClipboardList className="size-4" />}
              action={
                activeOrders.length > 0 ? (
                  <span className="rounded-[3px] border border-amber-700/45 px-2 py-[0.3rem] text-[0.72rem] font-bold uppercase leading-none tracking-[0.07em] text-amber-900">
                    {activeOrders.length} in progress
                  </span>
                ) : null
              }
            />

            {orders.length === 0 ? (
              <EmptyState
                icon={<ClipboardList className="size-6" />}
                title="No orders yet"
                description="Create this client's first Faral order and it will appear here."
                action={
                  <Link
                    href={`/orders/new?customer=${customer.id}`}
                    className={buttonClasses({ variant: "primary", size: "sm" })}
                  >
                    <Plus className="size-3.5" /> Create order
                  </Link>
                }
              />
            ) : (
              <>
                <div className="hidden overflow-x-auto md:block">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th scope="col">Order</th>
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
                        <OrderRow key={order.id} order={order} />
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="divide-y divide-cream-200 md:hidden">
                  {orders.map((order) => (
                    <OrderMobileCard key={order.id} order={order} />
                  ))}
                </div>
              </>
            )}
          </Card>

          <Card className="overflow-hidden">
            <CardHeader
              title="Item-wise history"
              description="What this client has ordered most, across all non-cancelled orders."
              icon={<Package className="size-4" />}
            />
            {productTotals.length === 0 ? (
              <EmptyState
                icon={<Package className="size-6" />}
                title="No item history"
                description="Products from this client's orders will be summarised here."
              />
            ) : (
              <div className="divide-y divide-cream-200">
                {productTotals.map((product) => (
                  <div
                    key={product.name}
                    className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-maroon-900">
                        {product.name}
                      </p>
                      <p className="mt-0.5 text-[0.88rem] text-brown-700/55">
                        {formatKg(product.quantity)} across {product.orders}{" "}
                        {product.orders === 1 ? "order" : "orders"}
                      </p>
                    </div>
                    <p className="shrink-0 font-mono text-base font-semibold tabular-nums text-maroon-900">
                      {formatINR(product.amount)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader
              title="Contact"
              icon={<UserRound className="size-4" />}
            />
            <CardBody className="space-y-4">
              <div className="flex items-start gap-3">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-full border border-gold-500/25 bg-cream-100 font-display text-base font-semibold text-maroon-800">
                  {getInitials(customer.name)}
                </span>
                <div className="min-w-0">
                  <p className="font-display text-base font-semibold text-maroon-900">
                    {customer.name}
                  </p>
                  <p className="text-[0.9rem] text-brown-700/60">
                    {displayPhone(customer.mobile)}
                  </p>
                  {customer.whatsapp &&
                  customer.whatsapp !== customer.mobile ? (
                    <p className="mt-0.5 flex items-center gap-1 text-[0.88rem] text-emerald-700">
                      <MessageCircle className="size-3" />
                      {displayPhone(customer.whatsapp)}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <a
                  href={telHref(customer.mobile)}
                  className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-gold-500/25 bg-white/80 px-3 text-xs font-semibold text-brown-700 transition hover:bg-gold-50"
                >
                  <Phone className="size-3.5" /> Call
                </a>
                <a
                  href={whatsappHref(
                    customer.whatsapp || customer.mobile,
                    whatsappMessage,
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-maroon-900/25 px-3 text-[0.88rem] font-medium text-brown-700 transition hover:border-maroon-900/40 hover:bg-cream-50"
                >
                  <MessageCircle className="size-3.5" /> WhatsApp
                </a>
              </div>

              {customer.address ? (
                <div className="flex items-start gap-2.5 border-t border-cream-200 pt-3">
                  <MapPin className="mt-0.5 size-3.5 shrink-0 text-gold-700" />
                  <div>
                    <p className="text-[0.78rem] font-medium text-brown-700/45">
                      Delivery address
                    </p>
                    <p className="mt-0.5 whitespace-pre-line text-[0.9rem] leading-relaxed text-brown-800">
                      {customer.address}
                    </p>
                  </div>
                </div>
              ) : null}

              {customer.notes ? (
                <div className="border-t border-cream-200 pt-3">
                  <p className="text-[0.78rem] font-medium text-brown-700/45">
                    Notes
                  </p>
                  <p className="mt-1 whitespace-pre-line rounded-lg bg-cream-100/70 px-3 py-2 text-[0.88rem] leading-relaxed text-brown-700/70">
                    {customer.notes}
                  </p>
                </div>
              ) : null}

              <div className="space-y-2 border-t border-cream-200 pt-3 text-[0.8rem] text-brown-700/50">
                <p className="flex items-center justify-between gap-2">
                  <span>Customer since</span>
                  <span className="font-medium text-brown-800">
                    {formatDate(customer.created_at)}
                  </span>
                </p>
                <p className="flex items-center justify-between gap-2">
                  <span>Last updated</span>
                  <span className="font-medium text-brown-800">
                    {formatDateTime(customer.updated_at)}
                  </span>
                </p>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Payment summary"
              description="Across all non-cancelled orders."
              icon={<Wallet className="size-4" />}
            />
            <CardBody className="space-y-3">
              <SummaryRow label="Total billed" value={formatINR(customer.total_spent)} />
              <SummaryRow
                label="Total received"
                value={formatINR(customer.total_paid)}
                tone="paid"
              />
              <div className="border-t border-gold-500/20 pt-3">
                <SummaryRow
                  label="Balance due"
                  value={formatINR(customer.total_remaining)}
                  tone={customer.total_remaining > 0 ? "due" : "paid"}
                  strong
                />
              </div>
              <Link
                href={`/orders/new?customer=${customer.id}`}
                className={buttonClasses({
                  variant: "secondary",
                  size: "sm",
                  className: "mt-1 w-full",
                })}
              >
                <Plus className="size-3.5" /> New order for {customer.name.split(" ")[0]}
              </Link>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}

function OrderRow({ order }: { order: OrderListItem }) {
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
        <p
          className="max-w-[15rem] truncate text-[0.9rem] text-brown-800"
          title={order.product_names}
        >
          {order.product_names || "No items"}
        </p>
        <p className="mt-0.5 text-[0.78rem] text-brown-700/45">
          {order.item_count} {order.item_count === 1 ? "item" : "items"} ·{" "}
          {formatKg(order.total_kg)}
        </p>
      </td>
      <td className="text-[0.9rem] text-brown-700/70">
        {formatDate(order.delivery_date)}
      </td>
      <td className="text-right">
        <p className="font-mono text-[0.92rem] font-semibold tabular-nums text-maroon-900">
          {formatINR(order.total)}
        </p>
        {Number(order.remaining_amount) > 0 ? (
          <p className="mt-0.5 text-[0.78rem] font-medium tabular-nums text-red-700">
            {formatINR(order.remaining_amount)} due
          </p>
        ) : null}
      </td>
      <td>
        <OrderStatusBadge status={order.status} />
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
  return (
    <article className="px-4 py-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <Link
            href={`/orders/${order.id}`}
            className="whitespace-nowrap font-mono text-[0.85rem] font-medium text-maroon-800 hover:underline"
          >
            {order.order_number}
          </Link>
          <p className="text-[0.8rem] text-brown-700/45">
            {formatDate(order.order_date)} · {formatKg(order.total_kg)}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <OrderStatusBadge status={order.status} />
          <PaymentBadge status={order.payment_status} />
        </div>
      </div>

      <p className="mt-2 line-clamp-2 text-[0.9rem] leading-relaxed text-brown-700/65">
        {order.product_names || "No items"}
      </p>

      <div className="mt-3 flex items-end justify-between gap-3">
        <p className="text-[0.88rem] text-brown-700/50">
          Delivery {formatDate(order.delivery_date)}
        </p>
        <p className="font-mono text-base font-semibold tabular-nums text-maroon-900">
          {formatINR(order.total)}
        </p>
      </div>

      <div className="mt-2 flex items-center justify-between gap-2">
        <p
          className={`text-[0.8rem] font-medium ${
            Number(order.remaining_amount) > 0
              ? "text-red-700"
              : "text-emerald-700"
          }`}
        >
          {Number(order.remaining_amount) > 0
            ? `${formatINR(order.remaining_amount)} balance`
            : "Fully paid"}
        </p>
        <Link
          href={`/orders/${order.id}`}
          className="inline-flex min-h-8 items-center rounded-lg px-2 text-[0.88rem] font-semibold text-maroon-700 hover:bg-cream-100"
        >
          Open order <ArrowRight className="size-3" />
        </Link>
      </div>
    </article>
  );
}

function SummaryRow({
  label,
  value,
  tone,
  strong = false,
}: {
  label: string;
  value: string;
  tone?: "paid" | "due";
  strong?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3 text-sm">
      <span className={strong ? "font-semibold text-brown-800" : "text-brown-700/65"}>
        {label}
      </span>
      <span
        className={`tabular-nums ${
          strong
            ? "font-display text-lg font-semibold"
            : "font-medium"
        } ${
          tone === "paid"
            ? "text-emerald-700"
            : tone === "due"
              ? "text-red-700"
              : "text-maroon-900"
        }`}
      >
        {value}
      </span>
    </div>
  );
}

function summariseItems(orders: OrderListItem[]) {
  const totals = new Map<
    string,
    { name: string; quantity: number; amount: number; orderIds: Set<string> }
  >();

  for (const order of orders) {
    if (order.status === "cancelled") continue;
    for (const item of order.items as LineItemSummary[]) {
      const existing = totals.get(item.product_name);
      if (existing) {
        existing.quantity += Number(item.quantity_kg);
        existing.amount += Number(item.total_amount);
        existing.orderIds.add(order.id);
      } else {
        totals.set(item.product_name, {
          name: item.product_name,
          quantity: Number(item.quantity_kg),
          amount: Number(item.total_amount),
          orderIds: new Set([order.id]),
        });
      }
    }
  }

  return [...totals.values()]
    .map((entry) => ({
      name: entry.name,
      quantity: entry.quantity,
      amount: entry.amount,
      orders: entry.orderIds.size,
    }))
    .sort((a, b) => b.amount - a.amount);
}
