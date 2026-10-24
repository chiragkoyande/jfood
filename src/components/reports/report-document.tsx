import { formatDate, formatDateTime } from "@/lib/dates";
import { formatINR, formatKg } from "@/lib/utils";
import type {
  BusinessSettings,
  DashboardMetrics,
  ProductReportRow,
} from "@/types";

export function ReportDocument({
  settings,
  logoUrl,
  metrics,
  rows,
  rangeLabel,
  from,
  to,
}: {
  settings: BusinessSettings;
  logoUrl: string | null;
  metrics: DashboardMetrics;
  rows: ProductReportRow[];
  rangeLabel: string;
  from: string | null;
  to: string | null;
}) {
  const totals = rows.reduce(
    (acc, row) => ({
      orders: acc.orders + row.order_count,
      kg: acc.kg + row.total_kg,
      sales: acc.sales + row.total_sales,
      pending: acc.pending + row.pending_kg,
      confirmed: acc.confirmed + row.confirmed_kg,
      preparing: acc.preparing + row.preparing_kg,
      ready: acc.ready + row.ready_kg,
      delivered: acc.delivered + row.delivered_kg,
      cancelled: acc.cancelled + row.cancelled_kg,
    }),
    {
      orders: 0,
      kg: 0,
      sales: 0,
      pending: 0,
      confirmed: 0,
      preparing: 0,
      ready: 0,
      delivered: 0,
      cancelled: 0,
    },
  );

  const periodText =
    from && to
      ? from === to
        ? formatDate(from)
        : `${formatDate(from)} – ${formatDate(to)}`
      : "All time";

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
            Sales Report
          </p>
          <p className="mt-0.5 text-sm font-bold text-brown-900">{rangeLabel}</p>
          <p className="text-[0.66rem] text-brown-700/65">{periodText}</p>
          <p className="mt-1 text-[0.62rem] text-brown-700/55">
            {settings.mobile} · WhatsApp {settings.whatsapp}
          </p>
        </div>
      </header>

      <section className="mt-5 grid grid-cols-3 gap-2.5">
        <SummaryTile label="Orders" value={metrics.total_orders.toLocaleString("en-IN")} />
        <SummaryTile label="Total kg" value={formatKg(metrics.total_kg)} />
        <SummaryTile label="Sales value" value={formatINR(metrics.total_order_value)} strong />
        <SummaryTile label="Collected" value={formatINR(metrics.total_paid)} tone="paid" />
        <SummaryTile label="Balance due" value={formatINR(metrics.total_remaining)} tone="due" />
        <SummaryTile
          label="Cancelled orders"
          value={metrics.cancelled_orders.toLocaleString("en-IN")}
        />
      </section>

      <table className="mt-5 w-full border-collapse text-[0.6rem]">
        <thead>
          <tr className="bg-cream-100">
            <th className="border border-cream-300 px-1.5 py-2 text-left font-bold uppercase tracking-wide text-brown-700">
              Product
            </th>
            <th className="border border-cream-300 px-1.5 py-2 text-right font-bold uppercase tracking-wide text-brown-700">
              Orders
            </th>
            <th className="border border-cream-300 px-1.5 py-2 text-right font-bold uppercase tracking-wide text-brown-700">
              Total kg
            </th>
            <th className="border border-cream-300 px-1.5 py-2 text-right font-bold uppercase tracking-wide text-brown-700">
              Sales
            </th>
            <th className="border border-cream-300 px-1.5 py-2 text-right font-bold uppercase tracking-wide text-brown-700">
              Pending
            </th>
            <th className="border border-cream-300 px-1.5 py-2 text-right font-bold uppercase tracking-wide text-brown-700">
              Confirmed
            </th>
            <th className="border border-cream-300 px-1.5 py-2 text-right font-bold uppercase tracking-wide text-brown-700">
              Preparing
            </th>
            <th className="border border-cream-300 px-1.5 py-2 text-right font-bold uppercase tracking-wide text-brown-700">
              Ready
            </th>
            <th className="border border-cream-300 px-1.5 py-2 text-right font-bold uppercase tracking-wide text-brown-700">
              Delivered
            </th>
            <th className="border border-cream-300 px-1.5 py-2 text-right font-bold uppercase tracking-wide text-brown-700">
              Cancelled
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.product_id}>
              <td className="border border-cream-300 px-1.5 py-1.5 font-medium text-brown-900">
                {row.product_name}
                {!row.active ? (
                  <span className="ml-1 text-[0.52rem] uppercase tracking-wide text-stone-500">
                    (inactive)
                  </span>
                ) : null}
              </td>
              <td className="border border-cream-300 px-1.5 py-1.5 text-right tabular-nums">
                {row.order_count}
              </td>
              <td className="border border-cream-300 px-1.5 py-1.5 text-right tabular-nums">
                {formatKg(row.total_kg)}
              </td>
              <td className="border border-cream-300 px-1.5 py-1.5 text-right font-semibold tabular-nums">
                {formatINR(row.total_sales)}
              </td>
              <td className="border border-cream-300 px-1.5 py-1.5 text-right tabular-nums">
                {formatKg(row.pending_kg)}
              </td>
              <td className="border border-cream-300 px-1.5 py-1.5 text-right tabular-nums">
                {formatKg(row.confirmed_kg)}
              </td>
              <td className="border border-cream-300 px-1.5 py-1.5 text-right tabular-nums">
                {formatKg(row.preparing_kg)}
              </td>
              <td className="border border-cream-300 px-1.5 py-1.5 text-right tabular-nums">
                {formatKg(row.ready_kg)}
              </td>
              <td className="border border-cream-300 px-1.5 py-1.5 text-right tabular-nums">
                {formatKg(row.delivered_kg)}
              </td>
              <td className="border border-cream-300 px-1.5 py-1.5 text-right tabular-nums text-stone-600">
                {formatKg(row.cancelled_kg)}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="bg-cream-100/80">
            <td className="border border-cream-300 px-1.5 py-2 text-[0.58rem] font-bold uppercase tracking-wide text-brown-700">
              Total
            </td>
            <td className="border border-cream-300 px-1.5 py-2 text-right font-bold tabular-nums">
              {totals.orders}
            </td>
            <td className="border border-cream-300 px-1.5 py-2 text-right font-bold tabular-nums">
              {formatKg(totals.kg)}
            </td>
            <td className="border border-cream-300 px-1.5 py-2 text-right font-bold tabular-nums">
              {formatINR(totals.sales)}
            </td>
            <td className="border border-cream-300 px-1.5 py-2 text-right font-semibold tabular-nums">
              {formatKg(totals.pending)}
            </td>
            <td className="border border-cream-300 px-1.5 py-2 text-right font-semibold tabular-nums">
              {formatKg(totals.confirmed)}
            </td>
            <td className="border border-cream-300 px-1.5 py-2 text-right font-semibold tabular-nums">
              {formatKg(totals.preparing)}
            </td>
            <td className="border border-cream-300 px-1.5 py-2 text-right font-semibold tabular-nums">
              {formatKg(totals.ready)}
            </td>
            <td className="border border-cream-300 px-1.5 py-2 text-right font-semibold tabular-nums">
              {formatKg(totals.delivered)}
            </td>
            <td className="border border-cream-300 px-1.5 py-2 text-right font-semibold tabular-nums text-stone-600">
              {formatKg(totals.cancelled)}
            </td>
          </tr>
        </tfoot>
      </table>

      <section className="mt-4 flex flex-wrap items-start justify-between gap-4 border-t border-cream-300 pt-3 text-[0.62rem] leading-relaxed text-brown-700/75">
        <p className="max-w-[32rem]">
          <span className="font-semibold text-brown-800">Method:</span> Sales,
          kilograms and order counts exclude cancelled orders. Cancelled
          quantities are shown separately. Figures use each order&apos;s saved
          item names and rates.
        </p>
        <p className="text-right text-[0.58rem] text-brown-700/50">
          Generated {formatDateTime(new Date().toISOString())}
          <br />
          For internal use · {settings.business_name}
        </p>
      </section>

      <footer className="mt-8 flex items-end justify-between gap-6 text-[0.6rem] text-brown-700/60">
        <div>
          <p className="mb-8">Prepared by</p>
          <p className="border-t border-brown-700/30 pt-1 pr-12">&nbsp;</p>
        </div>
        <div className="text-right">
          <p className="mb-8">For {settings.business_name}</p>
          <p className="border-t border-brown-700/30 pt-1 pl-12">&nbsp;</p>
        </div>
      </footer>

      <p className="mt-4 text-center text-[0.55rem] uppercase tracking-[0.18em] text-brown-700/35">
        {settings.business_name} · {settings.tagline}
      </p>
    </div>
  );
}

function SummaryTile({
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
    <div className="rounded-lg border border-cream-300 bg-cream-50 px-2.5 py-2">
      <p className="text-[0.55rem] font-bold uppercase tracking-[0.09em] text-brown-700/55">
        {label}
      </p>
      <p
        className={`mt-1 font-display text-base font-semibold tabular-nums ${
          tone === "paid"
            ? "text-emerald-700"
            : tone === "due"
              ? "text-red-700"
              : strong
                ? "text-maroon-900"
                : "text-brown-900"
        }`}
      >
        {value}
      </p>
    </div>
  );
}
