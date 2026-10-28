import { formatDate, formatWeekday } from "@/lib/dates";
import { productNameMr } from "@/lib/constants";
import { displayPhone, formatINR, formatKg } from "@/lib/utils";
import type { DeliverySheet } from "@/lib/data";
import type { BusinessSettings } from "@/types";

export function DeliverySheetDocument({
  sheet,
  settings,
  logoUrl,
}: {
  sheet: DeliverySheet;
  settings: BusinessSettings;
  logoUrl: string | null;
}) {
  const stops = sheet.orders.length;
  const due = sheet.orders.reduce(
    (sum, order) => sum + Number(order.remaining_amount),
    0,
  );
  const room = sheet.capacityKg - sheet.totalKg;

  return (
    <div className="print-page mx-auto w-full max-w-[210mm] bg-white p-6 text-brown-900 shadow-xl sm:p-10 print:shadow-none">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-maroon-800 pb-4">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={logoUrl || "/brand/jagruti-mark.svg"}
            alt=""
            className="size-14 rounded-full object-cover ring-1 ring-gold-500/40"
          />
          <div>
            <p className="font-display text-xl font-semibold tracking-[0.01em] text-maroon-900">
              {settings.business_name}
            </p>
            <p className="text-[0.8rem] font-medium text-gold-700">
              {settings.tagline}
            </p>
            <p className="mt-0.5 max-w-xs text-[0.75rem] leading-relaxed text-brown-700/70">
              {settings.address}
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-[0.72rem] font-bold uppercase tracking-[0.14em] text-gold-700">
            Delivery sheet
          </p>
          <p className="mt-1 font-display text-lg font-semibold text-maroon-900">
            {formatDate(sheet.date)}
          </p>
          <p className="text-[0.8rem] text-brown-700/65">
            {formatWeekday(sheet.date)}
          </p>
          <p className="mt-1 text-[0.75rem] text-brown-700/55">
            {settings.mobile} · WhatsApp {settings.whatsapp}
          </p>
        </div>
      </header>

      <section className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 border-b border-cream-300 pb-4 text-[0.82rem] sm:grid-cols-4">
        <Figure label="Stops" value={String(stops)} />
        <Figure label="Total quantity" value={formatKg(sheet.totalKg)} />
        <Figure
          label="Kitchen capacity"
          value={sheet.capacityKg > 0 ? formatKg(sheet.capacityKg) : "—"}
        />
        <Figure
          label="Balance to collect"
          value={formatINR(due)}
          strong={due > 0}
        />
        {sheet.capacityKg > 0 ? (
          <p
            className={`col-span-2 text-[0.78rem] sm:col-span-4 ${
              room < 0 ? "font-medium text-red-700" : "text-brown-700/60"
            }`}
          >
            {room < 0
              ? `${formatKg(Math.abs(room))} over the daily capacity — check the batch before cooking.`
              : `${formatKg(room)} of capacity still free on this day.`}
          </p>
        ) : null}
        {sheet.cutoff ? (
          <p className="col-span-2 text-[0.78rem] text-brown-700/60 sm:col-span-4">
            {sheet.cutoff.title}: orders closed {formatDate(sheet.cutoff.order_by)}
            {sheet.cutoff.note ? ` · ${sheet.cutoff.note}` : ""}
          </p>
        ) : null}
      </section>

      {sheet.lines.length > 0 ? (
        <section className="print-avoid-break mt-4">
          <h2 className="text-[0.72rem] font-bold uppercase tracking-[0.12em] text-gold-700">
            Kitchen preparation
          </h2>
          <table className="mt-2 w-full border-collapse text-[0.82rem]">
            <thead>
              <tr className="bg-cream-100">
                <th className="border border-cream-300 px-2 py-1.5 text-left font-semibold text-brown-700">
                  Product
                </th>
                <th className="border border-cream-300 px-2 py-1.5 text-left font-semibold text-brown-700">
                  Marathi
                </th>
                <th className="border border-cream-300 px-2 py-1.5 text-right font-semibold text-brown-700">
                  Orders
                </th>
                <th className="border border-cream-300 px-2 py-1.5 text-right font-semibold text-brown-700">
                  Quantity
                </th>
              </tr>
            </thead>
            <tbody>
              {sheet.lines.map((line) => (
                <tr key={line.product_name}>
                  <td className="border border-cream-300 px-2 py-1.5 font-medium">
                    {line.product_name}
                  </td>
                  <td className="border border-cream-300 px-2 py-1.5 text-brown-700/70">
                    {productNameMr(line.product_name) ?? "—"}
                  </td>
                  <td className="border border-cream-300 px-2 py-1.5 text-right tabular-nums">
                    {line.order_count}
                  </td>
                  <td className="border border-cream-300 px-2 py-1.5 text-right font-mono tabular-nums">
                    {formatKg(line.total_kg)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td
                  colSpan={3}
                  className="border border-cream-300 bg-cream-50 px-2 py-1.5 text-right font-semibold"
                >
                  Total to prepare
                </td>
                <td className="border border-cream-300 bg-cream-50 px-2 py-1.5 text-right font-mono font-semibold tabular-nums">
                  {formatKg(sheet.totalKg)}
                </td>
              </tr>
            </tfoot>
          </table>
        </section>
      ) : null}

      <section className="mt-5">
        <h2 className="text-[0.72rem] font-bold uppercase tracking-[0.12em] text-gold-700">
          Door run
        </h2>

        {stops === 0 ? (
          <p className="mt-2 border border-cream-300 px-3 py-6 text-center text-[0.85rem] text-brown-700/60">
            No deliveries are booked for {formatDate(sheet.date)}.
          </p>
        ) : (
          <table className="mt-2 w-full border-collapse text-[0.8rem]">
            <thead>
              <tr className="bg-cream-100">
                <th className="w-7 border border-cream-300 px-1.5 py-1.5 text-left font-semibold text-brown-700">
                  #
                </th>
                <th className="border border-cream-300 px-2 py-1.5 text-left font-semibold text-brown-700">
                  Client &amp; address
                </th>
                <th className="border border-cream-300 px-2 py-1.5 text-left font-semibold text-brown-700">
                  Items
                </th>
                <th className="border border-cream-300 px-2 py-1.5 text-right font-semibold text-brown-700">
                  Qty
                </th>
                <th className="border border-cream-300 px-2 py-1.5 text-right font-semibold text-brown-700">
                  Amount
                </th>
                <th className="border border-cream-300 px-2 py-1.5 text-right font-semibold text-brown-700">
                  Due
                </th>
                <th className="w-10 border border-cream-300 px-1.5 py-1.5 text-center font-semibold text-brown-700">
                  ✓
                </th>
              </tr>
            </thead>
            <tbody>
              {sheet.orders.map((order, index) => (
                <tr key={order.id} className="print-avoid-break">
                  <td className="border border-cream-300 px-1.5 py-1.5 align-top text-brown-700/60">
                    {index + 1}
                  </td>
                  <td className="border border-cream-300 px-2 py-1.5 align-top">
                    <p className="font-semibold text-brown-900">
                      {order.customer_name}
                    </p>
                    <p className="text-[0.78rem] text-brown-700/75">
                      {displayPhone(order.customer_mobile)}
                    </p>
                    {order.customer_address ? (
                      <p className="mt-0.5 text-[0.74rem] leading-snug text-brown-700/65">
                        {order.customer_address}
                      </p>
                    ) : null}
                    <p className="mt-0.5 font-mono text-[0.7rem] text-brown-700/45">
                      {order.order_number}
                    </p>
                  </td>
                  <td className="border border-cream-300 px-2 py-1.5 align-top">
                    <ul className="space-y-0.5">
                      {order.items.length > 0 ? (
                        order.items.map((item, itemIndex) => (
                          <li key={`${item.product_name}-${itemIndex}`}>
                            {item.product_name}{" "}
                            <span className="font-mono text-brown-700/65">
                              {formatKg(item.quantity_kg)}
                            </span>
                          </li>
                        ))
                      ) : (
                        <li className="text-brown-700/45">No items</li>
                      )}
                    </ul>
                    {order.notes ? (
                      <p className="mt-1 border-t border-cream-300 pt-1 text-[0.74rem] italic text-brown-700/60">
                        {order.notes}
                      </p>
                    ) : null}
                  </td>
                  <td className="border border-cream-300 px-2 py-1.5 text-right align-top font-mono tabular-nums">
                    {formatKg(order.total_kg)}
                  </td>
                  <td className="border border-cream-300 px-2 py-1.5 text-right align-top font-mono tabular-nums">
                    {formatINR(order.total)}
                  </td>
                  <td
                    className={`border border-cream-300 px-2 py-1.5 text-right align-top font-mono tabular-nums ${
                      Number(order.remaining_amount) > 0
                        ? "font-semibold text-red-800"
                        : "text-brown-700/55"
                    }`}
                  >
                    {Number(order.remaining_amount) > 0
                      ? formatINR(order.remaining_amount)
                      : "Paid"}
                  </td>
                  <td className="border border-cream-300 px-1.5 py-1.5 align-top">
                    <span className="mx-auto block size-3.5 border border-brown-700/40" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <footer className="mt-8 flex items-end justify-between gap-6 border-t border-cream-300 pt-4 text-[0.75rem] text-brown-700/60">
        <div>
          <p>
            Prepared by: ______________________________
          </p>
          <p className="mt-4">
            Delivered by: _____________________________
          </p>
        </div>
        <div className="text-right">
          <p>Sheet printed for {formatDate(sheet.date)}</p>
          <p className="mt-0.5 font-mono text-[0.7rem]">
            {sheet.orders.length} stops · {formatKg(sheet.totalKg)}
          </p>
        </div>
      </footer>
    </div>
  );
}

function Figure({
  label,
  value,
  strong = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div>
      <p className="text-[0.72rem] font-medium text-brown-700/55">{label}</p>
      <p
        className={`mt-0.5 font-mono text-[0.95rem] ${
          strong ? "font-semibold text-red-800" : "font-medium text-maroon-900"
        }`}
      >
        {value}
      </p>
    </div>
  );
}
