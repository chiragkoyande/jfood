import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  CalendarClock,
  CalendarDays,
  ChefHat,
  ClipboardList,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Printer,
  ReceiptText,
  Truck,
  UserRound,
  Wallet,
} from "lucide-react";
import { getCustomer, getOrderDetails, getSettings, isUuid } from "@/lib/data";
import { requireProfile } from "@/lib/auth/server";
import { formatDate, formatDateTime, deliveryLabel } from "@/lib/dates";
import { PageHeader } from "@/components/ui/page-header";
import { buttonClasses } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Badge, OrderStatusBadge, PaymentBadge } from "@/components/ui/badge";
import { OrderStatusSelect } from "@/components/orders/order-status-select";
import { PaymentUpdateDialog } from "@/components/orders/payment-update-dialog";
import { DeleteOrderButton } from "@/components/orders/delete-order-button";
import { EmptyState } from "@/components/ui/empty-state";
import {
  displayPhone,
  formatINR,
  formatKg,
  formatPricePerKg,
  telHref,
  whatsappHref,
} from "@/lib/utils";

export const metadata: Metadata = {
  title: "Order details",
};

export const dynamic = "force-dynamic";

export default async function OrderDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireProfile();
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const order = await getOrderDetails(id);
  if (!order) notFound();

  const [{ settings }, customerStats] = await Promise.all([
    getSettings(),
    getCustomer(order.customer_id),
  ]);

  const totalKg = order.items.reduce(
    (sum, item) => sum + Number(item.quantity_kg),
    0,
  );
  const delivery = deliveryLabel(order.delivery_date, order.status);
  const isCancelled = order.status === "cancelled";
  const itemsSummary = order.items
    .map((item) => `${item.product_name} ${formatKg(item.quantity_kg)}`)
    .join(", ");
  const whatsappMessage = `Namaste ${order.customer.name}, this is ${settings.business_name}. Your order ${order.order_number} (${itemsSummary}) is currently ${order.status}. Total ${formatINR(order.total)}, balance ${formatINR(order.remaining_amount)}. Delivery date: ${formatDate(order.delivery_date)}. Thank you!`;
  const deliveryTone =
    delivery.tone === "late"
      ? "text-red-700"
      : delivery.tone === "today"
        ? "text-emerald-700"
        : delivery.tone === "urgent"
          ? "text-amber-700"
          : "text-brown-700/60";

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Order detail"
        title={
          <span className="flex flex-wrap items-center gap-2.5">
            {order.order_number}
            <OrderStatusBadge status={order.status} />
          </span>
        }
        description={`Placed ${formatDate(order.order_date)} for ${order.customer.name} · ${formatDate(order.delivery_date)} delivery`}
        actions={
          <>
            <Link
              href={`/orders/${order.id}/edit`}
              className={buttonClasses({ variant: "primary", size: "md" })}
            >
              <Pencil className="size-4" /> Edit order
            </Link>
            <Link
              href={`/orders/${order.id}/receipt`}
              target="_blank"
              className={buttonClasses({ variant: "secondary", size: "md" })}
            >
              <ReceiptText className="size-4" /> Receipt
            </Link>
            <Link
              href={`/orders/${order.id}/print`}
              target="_blank"
              className={buttonClasses({ variant: "outline", size: "md" })}
            >
              <Printer className="size-4" /> Print order
            </Link>
          </>
        }
      />

      {isCancelled ? (
        <div className="rounded-xl border border-stone-300 bg-stone-100 px-4 py-3 text-sm font-medium text-stone-700">
          This order is cancelled. It stays in the ledger but is excluded from
          sales, kilograms and product totals in reports.
        </div>
      ) : null}

      <Card className="overflow-hidden">
        <div className="grid grid-cols-2 divide-cream-200 sm:grid-cols-4 sm:divide-x">
          <div className="border-b border-cream-200 p-4 sm:border-b-0">
            <p className="text-[0.62rem] font-bold uppercase tracking-[0.09em] text-brown-700/50">
              Order total
            </p>
            <p className="mt-1.5 font-display text-2xl font-semibold tabular-nums text-maroon-900">
              {formatINR(order.total)}
            </p>
            <p className="mt-0.5 text-[0.66rem] text-brown-700/50">
              {order.items.length} {order.items.length === 1 ? "item" : "items"}{" "}
              · {formatKg(totalKg)}
            </p>
          </div>
          <div className="border-b border-cream-200 p-4 sm:border-b-0">
            <p className="text-[0.62rem] font-bold uppercase tracking-[0.09em] text-brown-700/50">
              Payment
            </p>
            <div className="mt-2">
              <PaymentBadge status={order.payment_status} />
            </div>
            <p className="mt-1.5 text-[0.66rem] text-brown-700/50">
              {formatINR(order.paid_amount)} received ·{" "}
              {formatINR(order.remaining_amount)} due
            </p>
          </div>
          <div className="p-4">
            <p className="text-[0.62rem] font-bold uppercase tracking-[0.09em] text-brown-700/50">
              Delivery
            </p>
            <p className={`mt-1.5 flex items-center gap-1.5 text-sm font-semibold ${deliveryTone}`}>
              <Truck className="size-3.5" /> {delivery.text}
            </p>
            <p className="mt-0.5 text-[0.66rem] text-brown-700/50">
              {formatDate(order.delivery_date)}
            </p>
          </div>
          <div className="p-4">
            <p className="text-[0.62rem] font-bold uppercase tracking-[0.09em] text-brown-700/50">
              Prepared / supplied
            </p>
            <p className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-brown-800">
              <ChefHat className="size-3.5 text-gold-700" />
              {order.prepared_by || "Not assigned"}
            </p>
            <p className="mt-0.5 text-[0.66rem] text-brown-700/50">
              Updated {formatDateTime(order.updated_at)}
            </p>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:items-start">
        <div className="space-y-4">
          <Card className="overflow-hidden">
            <CardHeader
              title="Order items"
              description="Product names and rates are preserved exactly as they were when this order was saved."
              icon={<ClipboardList className="size-4" />}
              action={
                <Badge className="border-gold-500/25 bg-cream-100 text-brown-700">
                  {formatKg(totalKg)}
                </Badge>
              }
            />

            {order.items.length === 0 ? (
              <EmptyState
                icon={<ClipboardList className="size-6" />}
                title="No items on this order"
                description="Edit the order to add products."
              />
            ) : (
              <>
                <div className="divide-y divide-cream-200 md:hidden">
                  {order.items.map((item) => (
                    <div key={item.id} className="px-4 py-3.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-maroon-900">
                            {item.product_name}
                          </p>
                          <p className="mt-0.5 text-[0.68rem] text-brown-700/55">
                            {formatKg(item.quantity_kg)} ×{" "}
                            {formatPricePerKg(item.price_per_kg)}
                          </p>
                        </div>
                        <p className="shrink-0 font-display text-base font-semibold tabular-nums text-maroon-900">
                          {formatINR(item.total_amount)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="hidden md:block">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th className="text-right">Quantity</th>
                        <th className="text-right">Rate</th>
                        <th className="text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {order.items.map((item) => (
                        <tr key={item.id}>
                          <td className="font-medium text-maroon-900">
                            {item.product_name}
                          </td>
                          <td className="text-right tabular-nums">
                            {formatKg(item.quantity_kg)}
                          </td>
                          <td className="text-right tabular-nums">
                            {formatPricePerKg(item.price_per_kg)}
                          </td>
                          <td className="text-right font-display font-semibold tabular-nums text-maroon-900">
                            {formatINR(item.total_amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            <div className="border-t border-cream-200 bg-cream-50/70 px-4 py-4 sm:px-5">
              <dl className="ml-auto max-w-xs space-y-2 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-brown-700/65">Subtotal</dt>
                  <dd className="font-medium tabular-nums text-brown-900">
                    {formatINR(order.subtotal)}
                  </dd>
                </div>
                {Number(order.discount) > 0 ? (
                  <div className="flex justify-between gap-4">
                    <dt className="text-brown-700/65">Discount</dt>
                    <dd className="font-medium tabular-nums text-emerald-700">
                      − {formatINR(order.discount)}
                    </dd>
                  </div>
                ) : null}
                <div className="border-t border-gold-500/20 pt-2">
                  <div className="flex items-baseline justify-between gap-4">
                    <dt className="font-semibold text-maroon-900">Total</dt>
                    <dd className="font-display text-xl font-semibold tabular-nums text-maroon-900">
                      {formatINR(order.total)}
                    </dd>
                  </div>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-brown-700/65">Paid</dt>
                  <dd className="font-medium tabular-nums text-emerald-700">
                    {formatINR(order.paid_amount)}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="font-semibold text-brown-800">Balance due</dt>
                  <dd
                    className={`font-semibold tabular-nums ${
                      Number(order.remaining_amount) > 0
                        ? "text-red-700"
                        : "text-emerald-700"
                    }`}
                  >
                    {formatINR(order.remaining_amount)}
                  </dd>
                </div>
              </dl>
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Notes"
              description="Internal instructions for this order."
              icon={<ClipboardList className="size-4" />}
            />
            <CardBody>
              {order.notes ? (
                <p className="whitespace-pre-line text-sm leading-relaxed text-brown-800">
                  {order.notes}
                </p>
              ) : (
                <p className="text-sm text-brown-700/40">
                  No notes on this order.
                </p>
              )}
            </CardBody>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader
              title="Client"
              icon={<UserRound className="size-4" />}
              action={
                <Link
                  href={`/customers/${order.customer_id}`}
                  className="text-[0.7rem] font-semibold text-maroon-700 hover:underline"
                >
                  View profile
                </Link>
              }
            />
            <CardBody className="space-y-3">
              <div className="flex items-start gap-3">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full border border-gold-500/25 bg-cream-100 font-display text-base font-semibold text-maroon-800">
                  {order.customer.name
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((part) => part[0]?.toUpperCase())
                    .join("")}
                </span>
                <div className="min-w-0">
                  <p className="font-display text-base font-semibold text-maroon-900">
                    {order.customer.name}
                  </p>
                  <p className="text-[0.7rem] text-brown-700/60">
                    {displayPhone(order.customer.mobile)}
                  </p>
                  {customerStats ? (
                    <p className="mt-1 text-[0.64rem] text-brown-700/45">
                      {customerStats.total_orders} orders ·{" "}
                      {formatINR(customerStats.total_spent)} lifetime
                    </p>
                  ) : null}
                </div>
              </div>

              {order.customer.address ? (
                <p className="flex items-start gap-2 border-t border-cream-200 pt-3 text-[0.72rem] leading-relaxed text-brown-700/65">
                  <MapPin className="mt-0.5 size-3.5 shrink-0 text-gold-700" />
                  {order.customer.address}
                </p>
              ) : null}

              <div className="flex flex-wrap gap-2 border-t border-cream-200 pt-3">
                <a
                  href={telHref(order.customer.mobile)}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-gold-500/25 bg-white/80 px-3 text-[0.7rem] font-semibold text-brown-700 transition hover:bg-gold-50"
                >
                  <Phone className="size-3" /> Call
                </a>
                <a
                  href={whatsappHref(
                    order.customer.whatsapp || order.customer.mobile,
                    whatsappMessage,
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-[0.7rem] font-semibold text-emerald-800 transition hover:bg-emerald-100"
                >
                  <MessageCircle className="size-3" /> WhatsApp update
                </a>
                <Link
                  href={`/orders/new?customer=${order.customer_id}`}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-cream-300 bg-cream-100 px-3 text-[0.7rem] font-semibold text-maroon-800 transition hover:bg-cream-200"
                >
                  New order
                </Link>
              </div>

              {order.customer.notes ? (
                <p className="rounded-lg bg-cream-100/70 px-3 py-2 text-[0.68rem] leading-relaxed text-brown-700/60">
                  <span className="font-semibold text-brown-800">
                    Client note:
                  </span>{" "}
                  {order.customer.notes}
                </p>
              ) : null}
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Payment"
              icon={<Wallet className="size-4" />}
              action={<PaymentBadge status={order.payment_status} />}
            />
            <CardBody className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-cream-200 bg-cream-50/80 px-3 py-2.5">
                  <p className="text-[0.58rem] font-bold uppercase tracking-wider text-brown-700/45">
                    Received
                  </p>
                  <p className="mt-1 font-display text-lg font-semibold tabular-nums text-emerald-800">
                    {formatINR(order.paid_amount)}
                  </p>
                </div>
                <div className="rounded-xl border border-cream-200 bg-cream-50/80 px-3 py-2.5">
                  <p className="text-[0.58rem] font-bold uppercase tracking-wider text-brown-700/45">
                    Balance
                  </p>
                  <p
                    className={`mt-1 font-display text-lg font-semibold tabular-nums ${
                      Number(order.remaining_amount) > 0
                        ? "text-red-700"
                        : "text-emerald-700"
                    }`}
                  >
                    {formatINR(order.remaining_amount)}
                  </p>
                </div>
              </div>
              <PaymentUpdateDialog
                orderId={order.id}
                orderNumber={order.order_number}
                subtotal={Number(order.subtotal)}
                discount={Number(order.discount)}
                paidAmount={Number(order.paid_amount)}
              />
              <p className="text-[0.66rem] leading-relaxed text-brown-700/45">
                Discounts and payments update the balance immediately. Payment
                status is always derived from the amounts.
              </p>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Order information"
              icon={<CalendarDays className="size-4" />}
            />
            <CardBody className="space-y-3">
              <MetaRow
                icon={<CalendarDays className="size-3.5" />}
                label="Order date"
                value={formatDate(order.order_date)}
              />
              <MetaRow
                icon={<Truck className="size-3.5" />}
                label="Delivery date"
                value={formatDate(order.delivery_date)}
              />
              <MetaRow
                icon={<ChefHat className="size-3.5" />}
                label="Prepared / supplied by"
                value={order.prepared_by || "Not assigned"}
              />
              <MetaRow
                icon={<CalendarClock className="size-3.5" />}
                label="Created"
                value={formatDateTime(order.created_at)}
              />
              <MetaRow
                icon={<CalendarClock className="size-3.5" />}
                label="Last updated"
                value={formatDateTime(order.updated_at)}
              />
              <div className="border-t border-cream-200 pt-3">
                <p className="mb-2 text-[0.62rem] font-bold uppercase tracking-wider text-brown-700/45">
                  Change status
                </p>
                <OrderStatusSelect orderId={order.id} status={order.status} />
              </div>
              <div className="border-t border-cream-200 pt-2">
                <DeleteOrderButton
                  orderId={order.id}
                  orderNumber={order.order_number}
                />
              </div>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}

function MetaRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-0.5 text-gold-700">{icon}</span>
      <div className="min-w-0">
        <p className="text-[0.6rem] font-bold uppercase tracking-wider text-brown-700/40">
          {label}
        </p>
        <p className="text-[0.78rem] font-medium text-brown-800">{value}</p>
      </div>
    </div>
  );
}
