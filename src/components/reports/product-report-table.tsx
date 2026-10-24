import { PackageOpen } from "lucide-react";
import { formatINR, formatKg, formatInteger } from "@/lib/utils";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import type { ProductReportRow } from "@/types";

const STATUS_FIELDS: {
  key: keyof Pick<
    ProductReportRow,
    | "pending_kg"
    | "confirmed_kg"
    | "preparing_kg"
    | "ready_kg"
    | "delivered_kg"
    | "cancelled_kg"
  >;
  label: string;
  dot: string;
}[] = [
  { key: "pending_kg", label: "Pending", dot: "bg-amber-500" },
  { key: "confirmed_kg", label: "Confirmed", dot: "bg-sky-500" },
  { key: "preparing_kg", label: "Preparing", dot: "bg-orange-500" },
  { key: "ready_kg", label: "Ready", dot: "bg-violet-500" },
  { key: "delivered_kg", label: "Delivered", dot: "bg-emerald-600" },
  { key: "cancelled_kg", label: "Cancelled", dot: "bg-stone-400" },
];

export function ProductReportTable({
  rows,
  showConfirmed = false,
  showImage = false,
  emptyAction,
}: {
  rows: ProductReportRow[];
  showConfirmed?: boolean;
  showImage?: boolean;
  emptyAction?: React.ReactNode;
}) {
  if (rows.length === 0) {
    return (
      <EmptyState
        icon={<PackageOpen className="size-6" />}
        title="No products yet"
        description="Add your first product to start recording Faral orders."
        action={emptyAction}
      />
    );
  }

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

  const statusFields = showConfirmed
    ? STATUS_FIELDS
    : STATUS_FIELDS.filter((field) => field.key !== "confirmed_kg");

  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">Product</th>
              <th scope="col" className="text-right">
                Orders
              </th>
              <th scope="col" className="text-right">
                Total kg
              </th>
              <th scope="col" className="text-right">
                Sales
              </th>
              {statusFields.map((field) => (
                <th key={field.key} scope="col" className="text-right">
                  {field.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.product_id}>
                <td>
                  <div className="flex items-center gap-2.5">
                    {showImage && row.image_url ? (
                      <span className="relative size-9 shrink-0 overflow-hidden rounded-lg border border-cream-300 bg-cream-100">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={row.image_url}
                          alt=""
                          className="size-full object-cover"
                          loading="lazy"
                        />
                      </span>
                    ) : null}
                    <div className="min-w-0">
                      <p className="font-semibold text-maroon-900">
                        {row.product_name}
                      </p>
                      {!row.active ? (
                        <Badge className="mt-1 border-stone-200 bg-stone-100 text-stone-600">
                          Inactive
                        </Badge>
                      ) : null}
                    </div>
                  </div>
                </td>
                <td className="text-right font-semibold tabular-nums">
                  {formatInteger(row.order_count)}
                </td>
                <td className="text-right font-semibold tabular-nums">
                  {formatKg(row.total_kg)}
                </td>
                <td className="text-right font-display text-[0.95rem] font-semibold tabular-nums text-maroon-900">
                  {formatINR(row.total_sales)}
                </td>
                {statusFields.map((field) => {
                  const value = row[field.key];
                  return (
                    <td
                      key={field.key}
                      className={`text-right text-xs tabular-nums ${
                        field.key === "cancelled_kg"
                          ? "text-stone-500"
                          : value > 0
                            ? "font-medium text-brown-800"
                            : "text-brown-700/30"
                      }`}
                    >
                      {value > 0 ? formatKg(value) : "—"}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-gold-500/25 bg-cream-100/70">
              <td className="px-4 py-3 text-[0.68rem] font-bold uppercase tracking-wider text-brown-700">
                Total
              </td>
              <td className="px-4 py-3 text-right text-sm font-bold tabular-nums text-maroon-900">
                {formatInteger(totals.orders)}
              </td>
              <td className="px-4 py-3 text-right text-sm font-bold tabular-nums text-maroon-900">
                {formatKg(totals.kg)}
              </td>
              <td className="px-4 py-3 text-right font-display text-sm font-semibold tabular-nums text-maroon-900">
                {formatINR(totals.sales)}
              </td>
              {statusFields.map((field) => {
                const value =
                  field.key === "pending_kg"
                    ? totals.pending
                    : field.key === "confirmed_kg"
                      ? totals.confirmed
                      : field.key === "preparing_kg"
                        ? totals.preparing
                        : field.key === "ready_kg"
                          ? totals.ready
                          : field.key === "delivered_kg"
                            ? totals.delivered
                            : totals.cancelled;
                return (
                  <td
                    key={field.key}
                    className="px-4 py-3 text-right text-xs font-semibold tabular-nums text-brown-800"
                  >
                    {formatKg(value)}
                  </td>
                );
              })}
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="divide-y divide-cream-200 md:hidden">
        {rows.map((row) => (
          <article key={row.product_id} className="px-4 py-4">
            <div className="flex items-start gap-3">
              {showImage && row.image_url ? (
                <span className="relative size-12 shrink-0 overflow-hidden rounded-xl border border-cream-300">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={row.image_url}
                    alt=""
                    className="size-full object-cover"
                    loading="lazy"
                  />
                </span>
              ) : null}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-base font-semibold text-maroon-900">
                    {row.product_name}
                  </h3>
                  {!row.active ? (
                    <Badge className="border-stone-200 bg-stone-100 text-stone-600">
                      Inactive
                    </Badge>
                  ) : null}
                </div>
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[0.7rem] text-brown-700/65">
                  <span>
                    <strong className="font-semibold text-brown-800">
                      {formatInteger(row.order_count)}
                    </strong>{" "}
                    orders
                  </span>
                  <span>
                    <strong className="font-semibold text-brown-800">
                      {formatKg(row.total_kg)}
                    </strong>{" "}
                    ordered
                  </span>
                </div>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-display text-lg font-semibold text-maroon-900">
                  {formatINR(row.total_sales)}
                </p>
                <p className="text-[0.58rem] font-bold uppercase tracking-wider text-brown-700/40">
                  Sales
                </p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {statusFields
                .filter((field) => row[field.key] > 0)
                .map((field) => (
                  <span
                    key={field.key}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[0.62rem] font-semibold ${
                      field.key === "cancelled_kg"
                        ? "border-stone-200 bg-stone-50 text-stone-600"
                        : "border-cream-300 bg-cream-50 text-brown-700"
                    }`}
                  >
                    <span className={`size-1.5 rounded-full ${field.dot}`} />
                    {field.label} {formatKg(row[field.key])}
                  </span>
                ))}
              {statusFields.every((field) => row[field.key] === 0) ? (
                <span className="text-[0.66rem] text-brown-700/45">
                  No quantities in this period
                </span>
              ) : null}
            </div>
          </article>
        ))}
        <div className="grid grid-cols-2 gap-3 bg-cream-100/70 px-4 py-4 text-sm">
          <div>
            <p className="text-[0.6rem] font-bold uppercase tracking-wider text-brown-700/50">
              Total orders
            </p>
            <p className="mt-0.5 font-semibold text-maroon-900">
              {formatInteger(totals.orders)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[0.6rem] font-bold uppercase tracking-wider text-brown-700/50">
              Total sales
            </p>
            <p className="mt-0.5 font-display font-semibold text-maroon-900">
              {formatINR(totals.sales)}
            </p>
          </div>
          <div>
            <p className="text-[0.6rem] font-bold uppercase tracking-wider text-brown-700/50">
              Total kg
            </p>
            <p className="mt-0.5 font-semibold text-maroon-900">
              {formatKg(totals.kg)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[0.6rem] font-bold uppercase tracking-wider text-brown-700/50">
              Cancelled kg
            </p>
            <p className="mt-0.5 font-semibold text-stone-600">
              {formatKg(totals.cancelled)}
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
