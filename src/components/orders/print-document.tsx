import { formatDate } from "@/lib/dates";
import { formatINR, formatKg } from "@/lib/utils";
import type { BusinessSettings, OrderWithDetails } from "@/types";

export function PrintDocument({
  order,
  settings,
  logoUrl,
  variant,
}: {
  order: OrderWithDetails;
  settings: BusinessSettings;
  logoUrl: string | null;
  variant: "order" | "receipt";
}) {
  const totalKg = order.items.reduce(
    (sum, item) => sum + Number(item.quantity_kg),
    0,
  );
  const isReceipt = variant === "receipt";

  return (
    <div className="print-page mx-auto w-full max-w-[210mm] bg-white p-6 text-brown-900 shadow-xl sm:p-10 print:shadow-none">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-maroon-800 pb-5">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={logoUrl || "/brand/jagruti-mark.svg"}
            alt=""
            className="size-16 rounded-full object-cover ring-1 ring-gold-500/40"
          />
          <div>
            <p className="font-display text-2xl font-bold uppercase tracking-[0.1em] text-maroon-900">
              {settings.business_name}
            </p>
            <p className="text-[0.66rem] font-semibold uppercase tracking-[0.16em] text-gold-700">
              {settings.tagline}
            </p>
            <p className="mt-1 max-w-xs text-[0.62rem] leading-relaxed text-brown-700/70">
              {settings.address}
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="font-display text-lg font-semibold uppercase tracking-[0.14em] text-maroon-800">
            {isReceipt ? "Payment Receipt" : "Order"}
          </p>
          <p className="mt-0.5 text-sm font-bold text-brown-900">
            {order.order_number}
          </p>
          <p className="text-[0.66rem] text-brown-700/65">
            {formatDate(order.order_date)}
          </p>
          <p className="mt-1 text-[0.62rem] text-brown-700/55">
            {settings.mobile} · WhatsApp {settings.whatsapp}
          </p>
        </div>
      </header>

      <section className="mt-5 grid gap-4 border-b border-cream-300 pb-5 sm:grid-cols-2">
        <div>
          <p className="text-[0.58rem] font-bold uppercase tracking-[0.12em] text-gold-700">
            Billed to
          </p>
          <p className="mt-1 font-display text-base font-semibold text-maroon-900">
            {order.customer.name}
          </p>
          <p className="text-[0.72rem] text-brown-800">
            {order.customer.mobile}
          </p>
          {order.customer.address ? (
            <p className="mt-0.5 max-w-xs text-[0.66rem] leading-relaxed text-brown-700/70">
              {order.customer.address}
            </p>
          ) : null}
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[0.68rem] sm:justify-items-end sm:text-right">
          <PrintMeta label="Delivery date" value={formatDate(order.delivery_date)} />
          <PrintMeta label="Status" value={titleCase(order.status)} />
          <PrintMeta label="Items" value={`${order.items.length} · ${formatKg(totalKg)}`} />
          <PrintMeta
            label="Prepared / supplied by"
            value={order.prepared_by || "—"}
          />
          {isReceipt ? (
            <PrintMeta
              label="Payment status"
              value={titleCase(order.payment_status)}
            />
          ) : null}
        </div>
      </section>

      <table className="mt-5 w-full border-collapse text-[0.74rem]">
        <thead>
          <tr className="bg-cream-100">
            <th className="border border-cream-300 px-2.5 py-2 text-left font-bold uppercase tracking-wide text-brown-700">
              #
            </th>
            <th className="border border-cream-300 px-2.5 py-2 text-left font-bold uppercase tracking-wide text-brown-700">
              Product
            </th>
            <th className="border border-cream-300 px-2.5 py-2 text-right font-bold uppercase tracking-wide text-brown-700">
              Quantity
            </th>
            <th className="border border-cream-300 px-2.5 py-2 text-right font-bold uppercase tracking-wide text-brown-700">
              Rate
            </th>
            <th className="border border-cream-300 px-2.5 py-2 text-right font-bold uppercase tracking-wide text-brown-700">
              Amount
            </th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((item, index) => (
            <tr key={item.id}>
              <td className="border border-cream-300 px-2.5 py-2 text-brown-700/60">
                {index + 1}
              </td>
              <td className="border border-cream-300 px-2.5 py-2 font-medium text-brown-900">
                {item.product_name}
              </td>
              <td className="border border-cream-300 px-2.5 py-2 text-right tabular-nums">
                {formatKg(item.quantity_kg)}
              </td>
              <td className="border border-cream-300 px-2.5 py-2 text-right tabular-nums">
                {formatINR(item.price_per_kg)}/kg
              </td>
              <td className="border border-cream-300 px-2.5 py-2 text-right font-semibold tabular-nums">
                {formatINR(item.total_amount)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <section className="mt-5 flex flex-col items-end">
        <dl className="w-full max-w-[17rem] space-y-1.5 text-[0.76rem]">
          <div className="flex justify-between gap-4">
            <dt className="text-brown-700/70">Subtotal</dt>
            <dd className="font-medium tabular-nums">{formatINR(order.subtotal)}</dd>
          </div>
          {Number(order.discount) > 0 ? (
            <div className="flex justify-between gap-4">
              <dt className="text-brown-700/70">Discount</dt>
              <dd className="font-medium tabular-nums text-emerald-700">
                − {formatINR(order.discount)}
              </dd>
            </div>
          ) : null}
          <div className="flex justify-between gap-4 border-t border-maroon-800/30 pt-1.5">
            <dt className="font-display text-base font-semibold text-maroon-900">
              Total
            </dt>
            <dd className="font-display text-base font-bold tabular-nums text-maroon-900">
              {formatINR(order.total)}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-brown-700/70">Amount received</dt>
            <dd className="font-medium tabular-nums text-emerald-700">
              {formatINR(order.paid_amount)}
            </dd>
          </div>
          <div className="flex justify-between gap-4 rounded bg-cream-100 px-2 py-1.5">
            <dt className="font-semibold text-brown-800">Balance due</dt>
            <dd className="font-bold tabular-nums text-maroon-900">
              {formatINR(order.remaining_amount)}
            </dd>
          </div>
        </dl>
      </section>

      {isReceipt ? (
        <p className="mt-4 rounded border border-gold-500/30 bg-gold-50/50 px-3 py-2 text-[0.66rem] font-medium text-brown-800">
          {Number(order.remaining_amount) > 0
            ? `Received with thanks. A balance of ${formatINR(order.remaining_amount)} is payable on delivery.`
            : "Received with thanks. This order is fully paid."}
        </p>
      ) : null}

      {order.notes ? (
        <section className="mt-4 border-t border-cream-300 pt-3">
          <p className="text-[0.58rem] font-bold uppercase tracking-[0.12em] text-gold-700">
            Notes
          </p>
          <p className="mt-1 whitespace-pre-line text-[0.68rem] leading-relaxed text-brown-700">
            {order.notes}
          </p>
        </section>
      ) : null}

      <section className="mt-5 border-t border-cream-300 pt-3">
        <p className="text-[0.66rem] leading-relaxed text-brown-700/75">
          {settings.receipt_note}
        </p>
        <p className="mt-1 text-[0.62rem] leading-relaxed text-brown-700/55">
          {settings.receipt_terms}
        </p>
      </section>

      <footer className="mt-8 flex items-end justify-between gap-6 text-[0.62rem] text-brown-700/60">
        <div>
          <p className="mb-8">Customer signature</p>
          <p className="border-t border-brown-700/30 pt-1 pr-10">
            Received by
          </p>
        </div>
        <div className="text-right">
          <p className="mb-8">
            Prepared / supplied by:{" "}
            <span className="font-semibold text-brown-800">
              {order.prepared_by || "—"}
            </span>
          </p>
          <p className="border-t border-brown-700/30 pt-1">
            For {settings.business_name}
          </p>
        </div>
      </footer>

      <p className="mt-4 text-center text-[0.55rem] uppercase tracking-[0.18em] text-brown-700/35">
        {settings.business_name} · {settings.tagline}
      </p>
    </div>
  );
}

function PrintMeta({ label, value }: { label: string; value: string }) {
  return (
    <>
      <p className="font-semibold text-brown-700/60">{label}</p>
      <p className="font-medium text-brown-900">{value}</p>
    </>
  );
}

function titleCase(value: string): string {
  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}
