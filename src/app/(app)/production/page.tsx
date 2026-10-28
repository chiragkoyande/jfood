import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  ChefHat,
  ClipboardList,
  MapPin,
  Phone,
  Plus,
  Printer,
  Truck,
  Users,
} from "lucide-react";
import { getProductionBoard, type ProductionDay } from "@/lib/data";
import { requireProfile } from "@/lib/auth/server";
import {
  formatDate,
  formatDateShort,
  formatWeekday,
  todayISO,
} from "@/lib/dates";
import { productNameMr } from "@/lib/constants";
import { PageHeader } from "@/components/ui/page-header";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { OrderStatusSelect } from "@/components/orders/order-status-select";
import { PaymentBadge } from "@/components/ui/badge";
import {
  displayPhone,
  formatINR,
  formatKg,
  getInitials,
  telHref,
  truncate,
} from "@/lib/utils";

export const metadata: Metadata = {
  title: "Production board",
};

export const dynamic = "force-dynamic";

const DAYS = 14;

export default async function ProductionPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireProfile();
  const params = await searchParams;
  const dateParam = Array.isArray(params.date) ? params.date[0] : params.date;
  const today = todayISO();
  const board = await getProductionBoard(today, DAYS);
  const selected =
    board.days.find((day) => day.date === dateParam) ??
    board.days.find((day) => day.date === board.nextDeliveryDate) ??
    board.days[0];

  const busyDay = [...board.days].sort((a, b) => b.totalKg - a.totalKg)[0];
  const upcomingKg = board.days.reduce((sum, day) => sum + day.totalKg, 0);
  const overCapacity = board.days.filter(
    (day) =>
      day.capacityKg > 0 &&
      day.totalKg > day.capacityKg &&
      day.orders.length > 0,
  ).length;
  const openOrders = board.days.reduce(
    (sum, day) => sum + day.orders.length,
    0,
  );

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Kitchen board"
        title="Production & delivery"
        description="What has to be cooked on each delivery day, how much room the kitchen has, and the run sheet for the door."
        actions={
          <>
            <Link
              href={`/production/print?date=${selected.date}`}
              className={buttonClasses({ variant: "outline", size: "md" })}
              target="_blank"
            >
              <Printer className="size-4" /> Delivery sheet
            </Link>
            <Link
              href="/orders/new"
              className={buttonClasses({ variant: "primary", size: "md" })}
            >
              <Plus className="size-4" /> New order
            </Link>
          </>
        }
      />

      <section
        aria-label="Production summary"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        <SummaryBlock
          label="Next 14 days"
          value={formatKg(upcomingKg)}
          sub={`${openOrders} open ${openOrders === 1 ? "order" : "orders"}`}
          icon={<ChefHat className="size-4" />}
        />
        <SummaryBlock
          label="Busiest day"
          value={busyDay?.totalKg ? formatKg(busyDay.totalKg) : "—"}
          sub={busyDay?.totalKg ? formatDateShort(busyDay.date) : "No batches yet"}
          icon={<ClipboardList className="size-4" />}
        />
        <SummaryBlock
          label="Capacity"
          value={
            board.capacityKg > 0 ? `${formatKg(board.capacityKg)} / day` : "Not set"
          }
          sub={
            overCapacity > 0
              ? `${overCapacity} ${overCapacity === 1 ? "day" : "days"} over capacity`
              : "Every batch fits the kitchen"
          }
          icon={<Users className="size-4" />}
          tone={overCapacity > 0 ? "warning" : undefined}
        />
        <SummaryBlock
          label="Next delivery"
          value={
            board.nextDeliveryDate
              ? formatDate(board.nextDeliveryDate)
              : "Nothing booked"
          }
          sub={
            board.nextDeliveryDate
              ? formatWeekday(board.nextDeliveryDate)
              : "Upcoming orders appear here"
          }
          icon={<Truck className="size-4" />}
        />
      </section>

      <section aria-labelledby="dates-heading">
        <BoardHeading
          number="01"
          label="Next fourteen days"
          title="The batch calendar"
          id="dates-heading"
        />
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-7">
          {board.days.map((day) => (
            <DayCard
              key={day.date}
              day={day}
              selected={day.date === selected.date}
              today={today}
            />
          ))}
        </div>
      </section>

      {selected.cutoff ? (
        <CutoffNotice cutoff={selected.cutoff} today={today} />
      ) : null}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[0.9fr_1.1fr] xl:items-start">
        <section aria-labelledby="batch-heading" className="min-w-0">
          <BoardHeading
            number="02"
            label={formatWeekday(selected.date)}
            title={`Batch for ${formatDateShort(selected.date)}`}
            id="batch-heading"
            action={
              <Link
                href={`/production/print?date=${selected.date}`}
                className="text-[0.9rem] font-medium text-maroon-800 hover:underline"
              >
                Print sheet <ArrowRight className="ml-0.5 inline size-3.5" />
              </Link>
            }
          />
          <div className="paper-panel mt-3 overflow-hidden">
            <div className="border-b border-maroon-900/10 px-4 py-4 sm:px-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="font-mono text-[1.6rem] font-medium leading-none tracking-[-0.04em] text-maroon-900">
                  {formatKg(selected.totalKg)}
                </p>
                <p className="text-[0.9rem] text-brown-700/65">
                  {selected.orders.length}{" "}
                  {selected.orders.length === 1 ? "order" : "orders"}
                  {selected.capacityKg > 0
                    ? ` · ${formatKg(selected.capacityKg)} capacity`
                    : ""}
                </p>
              </div>
              <CapacityBar day={selected} />
            </div>

            {selected.lines.length === 0 ? (
              <EmptyState
                icon={<ChefHat className="size-6" />}
                title="No preparation on this day"
                description="Orders booked for this delivery date will show their product totals here."
                action={
                  <Link
                    href="/orders/new"
                    className={buttonClasses({ variant: "secondary", size: "sm" })}
                  >
                    <Plus className="size-3.5" /> New order
                  </Link>
                }
              />
            ) : (
              <ul className="divide-y divide-maroon-900/10">
                {selected.lines.map((line) => {
                  const marathi = productNameMr(line.product_name);
                  return (
                    <li
                      key={line.product_name}
                      className="flex items-baseline justify-between gap-4 px-4 py-3 sm:px-5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[0.98rem] font-medium text-brown-900">
                          {line.product_name}
                        </p>
                        <p className="text-[0.85rem] text-brown-700/55">
                          {marathi ? `${marathi} · ` : ""}
                          {line.order_count}{" "}
                          {line.order_count === 1 ? "order" : "orders"}
                        </p>
                      </div>
                      <p className="shrink-0 font-mono text-[0.98rem] font-medium text-maroon-900">
                        {formatKg(line.total_kg)}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        <section aria-labelledby="run-heading" className="min-w-0">
          <BoardHeading
            number="03"
            label="Door run"
            title={`Deliveries on ${formatDateShort(selected.date)}`}
            id="run-heading"
            action={
              <span className="font-mono text-[0.88rem] text-brown-700/55">
                {selected.orders.length}{" "}
                {selected.orders.length === 1 ? "stop" : "stops"}
              </span>
            }
          />
          <div className="paper-panel mt-3 overflow-hidden">
            {selected.orders.length === 0 ? (
              <EmptyState
                icon={<Truck className="size-6" />}
                title="No deliveries on this day"
                description="Choose another date above, or book a new order for this delivery day."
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
                {selected.orders.map((order) => (
                  <li key={order.id} className="px-4 py-4 sm:px-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-maroon-900/15 bg-cream-100 font-display text-[0.78rem] font-medium text-maroon-800">
                          {getInitials(order.customer_name)}
                        </span>
                        <div className="min-w-0">
                          <Link
                            href={`/orders/${order.id}`}
                            className="block truncate text-[0.98rem] font-medium text-brown-900 hover:text-maroon-800 hover:underline"
                          >
                            {order.customer_name}
                          </Link>
                          <p className="font-mono text-[0.78rem] text-brown-700/45">
                            {order.order_number}
                          </p>
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="font-mono text-[0.92rem] font-medium text-maroon-900">
                          {formatINR(order.total)}
                        </p>
                        <p
                          className={`text-[0.82rem] ${
                            Number(order.remaining_amount) > 0
                              ? "text-red-800"
                              : "text-leaf-600"
                          }`}
                        >
                          {Number(order.remaining_amount) > 0
                            ? `${formatINR(order.remaining_amount)} due`
                            : "Paid"}
                        </p>
                      </div>
                    </div>

                    <p className="mt-2 line-clamp-2 text-[0.9rem] leading-relaxed text-brown-700/70">
                      {order.product_names || "No items"} ·{" "}
                      {formatKg(order.total_kg)}
                    </p>

                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[0.85rem] text-brown-700/60">
                      <a
                        href={telHref(order.customer_mobile)}
                        className="inline-flex items-center gap-1.5 hover:text-maroon-800"
                      >
                        <Phone className="size-3" />
                        {displayPhone(order.customer_mobile)}
                      </a>
                      {order.customer_address ? (
                        <span className="flex min-w-0 items-start gap-1.5">
                          <MapPin className="mt-0.5 size-3 shrink-0" />
                          <span className="truncate">
                            {truncate(order.customer_address, 58)}
                          </span>
                        </span>
                      ) : null}
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-maroon-900/10 pt-2.5">
                      <div className="flex items-center gap-2">
                        <OrderStatusSelect
                          orderId={order.id}
                          status={order.status}
                          compact
                        />
                        <PaymentBadge status={order.payment_status} />
                      </div>
                      <Link
                        href={`/orders/${order.id}`}
                        className="text-[0.85rem] font-medium text-maroon-800 hover:underline"
                      >
                        Open order <ArrowRight className="inline size-3" />
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      <section aria-labelledby="upcoming-heading">
        <BoardHeading
          number="04"
          label="Capacity watch"
          title="Where the kitchen is tight"
          id="upcoming-heading"
        />
        <div className="paper-panel mt-3 overflow-hidden">
          <div className="hidden overflow-x-auto md:block">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Delivery day</th>
                  <th>Orders</th>
                  <th>Batch</th>
                  <th>Capacity</th>
                  <th>Room left</th>
                  <th>Cut-off</th>
                </tr>
              </thead>
              <tbody>
                {board.days
                  .filter((day) => day.orders.length > 0)
                  .map((day) => {
                    const room = day.capacityKg - day.totalKg;
                    return (
                      <tr key={day.date}>
                        <td>
                          <Link
                            href={`/production?date=${day.date}`}
                            className="font-medium text-maroon-800 hover:underline"
                          >
                            {formatDate(day.date)}
                          </Link>
                          <p className="text-[0.8rem] text-brown-700/45">
                            {formatWeekday(day.date)}
                          </p>
                        </td>
                        <td className="tabular-nums">{day.orders.length}</td>
                        <td className="font-mono tabular-nums">
                          {formatKg(day.totalKg)}
                        </td>
                        <td className="font-mono tabular-nums text-brown-700/60">
                          {day.capacityKg > 0 ? formatKg(day.capacityKg) : "—"}
                        </td>
                        <td
                          className={`font-mono tabular-nums ${
                            day.capacityKg > 0 && room < 0
                              ? "text-red-700"
                              : "text-brown-700/70"
                          }`}
                        >
                          {day.capacityKg > 0
                            ? room < 0
                              ? `${formatKg(Math.abs(room))} over`
                              : formatKg(room)
                            : "—"}
                        </td>
                        <td className="text-[0.88rem] text-brown-700/65">
                          {day.cutoff ? day.cutoff.title : "—"}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>

          <div className="divide-y divide-maroon-900/10 md:hidden">
            {board.days
              .filter((day) => day.orders.length > 0)
              .map((day) => {
                const room = day.capacityKg - day.totalKg;
                return (
                  <Link
                    key={day.date}
                    href={`/production?date=${day.date}`}
                    className="flex items-center justify-between gap-3 px-4 py-3"
                  >
                    <div>
                      <p className="text-[0.92rem] font-medium text-brown-900">
                        {formatDateShort(day.date)}
                      </p>
                      <p className="text-[0.8rem] text-brown-700/50">
                        {day.orders.length}{" "}
                        {day.orders.length === 1 ? "order" : "orders"} ·{" "}
                        {formatKg(day.totalKg)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p
                        className={`font-mono text-[0.88rem] ${
                          day.capacityKg > 0 && room < 0
                            ? "text-red-700"
                            : "text-brown-700/70"
                        }`}
                      >
                        {day.capacityKg > 0
                          ? room < 0
                            ? `${formatKg(Math.abs(room))} over`
                            : `${formatKg(room)} free`
                          : "No capacity set"}
                      </p>
                      <p className="text-[0.8rem] text-brown-700/45">
                        {formatWeekday(day.date)}
                      </p>
                    </div>
                  </Link>
                );
              })}
            {board.days.every((day) => day.orders.length === 0) ? (
              <p className="px-4 py-6 text-center text-[0.9rem] text-brown-700/55">
                No upcoming deliveries in this window.
              </p>
            ) : null}
          </div>
        </div>
      </section>
    </div>
  );
}

function SummaryBlock({
  label,
  value,
  sub,
  icon,
  tone,
}: {
  label: string;
  value: string;
  sub: string;
  icon: React.ReactNode;
  tone?: "warning";
}) {
  return (
    <div className="paper-panel p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[0.82rem] text-brown-700/65">{label}</p>
        <span className={tone === "warning" ? "text-red-700" : "text-gold-700"}>
          {icon}
        </span>
      </div>
      <p className="mt-2 font-mono text-[1.35rem] font-medium leading-none tracking-[-0.04em] text-maroon-900">
        {value}
      </p>
      <p
        className={`mt-1.5 text-[0.82rem] leading-snug ${
          tone === "warning" ? "text-red-700" : "text-brown-700/55"
        }`}
      >
        {sub}
      </p>
    </div>
  );
}

function DayCard({
  day,
  selected,
  today,
}: {
  day: ProductionDay;
  selected: boolean;
  today: string;
}) {
  const percent =
    day.capacityKg > 0
      ? Math.min(100, Math.round((day.totalKg / day.capacityKg) * 100))
      : 0;
  const over = day.capacityKg > 0 && day.totalKg > day.capacityKg;

  return (
    <Link
      href={`/production?date=${day.date}`}
      aria-current={selected ? "date" : undefined}
      className={`rounded-[10px] border px-3 py-3 transition-colors ${
        selected
          ? "border-maroon-800 bg-maroon-800 text-cream-50"
          : "border-maroon-900/12 bg-cream-50/70 hover:border-maroon-900/30 hover:bg-cream-50"
      }`}
    >
      <div className="flex items-baseline justify-between gap-2">
        <p
          className={`text-[0.72rem] font-semibold uppercase tracking-[0.08em] ${
            selected ? "text-gold-200" : "text-brown-700/50"
          }`}
        >
          {day.date === today ? "Today" : formatWeekday(day.date).slice(0, 3)}
        </p>
        <p
          className={`font-mono text-[0.8rem] ${
            selected ? "text-cream-200/70" : "text-brown-700/45"
          }`}
        >
          {day.orders.length > 0 ? `${day.orders.length} ord` : "—"}
        </p>
      </div>
      <p
        className={`mt-1 font-display text-[1.15rem] font-medium leading-tight ${
          selected ? "text-cream-50" : "text-maroon-900"
        }`}
      >
        {formatDateShort(day.date)}
      </p>
      <p
        className={`mt-1 font-mono text-[0.88rem] ${
          selected ? "text-cream-100/85" : "text-brown-800"
        }`}
      >
        {day.totalKg > 0 ? formatKg(day.totalKg) : "—"}
      </p>
      {day.capacityKg > 0 ? (
        <div
          className={`mt-2 h-1 overflow-hidden rounded-full ${
            selected ? "bg-cream-50/20" : "bg-maroon-900/10"
          }`}
        >
          <span
            className={`block h-full rounded-full ${
              over
                ? "bg-red-600"
                : selected
                  ? "bg-gold-400"
                  : "bg-maroon-700/70"
            }`}
            style={{ width: `${Math.max(percent, day.totalKg > 0 ? 3 : 0)}%` }}
          />
        </div>
      ) : null}
    </Link>
  );
}

function CapacityBar({ day }: { day: ProductionDay }) {
  if (day.capacityKg <= 0) {
    return (
      <p className="mt-2 text-[0.82rem] text-brown-700/50">
        Set a daily capacity in Business settings to see the kitchen load.
      </p>
    );
  }

  const percent = Math.min(100, (day.totalKg / day.capacityKg) * 100);
  const over = day.totalKg > day.capacityKg;
  const room = day.capacityKg - day.totalKg;

  return (
    <div className="mt-3">
      <div className="h-2 overflow-hidden rounded-full bg-maroon-900/10">
        <span
          className={`block h-full rounded-full ${
            over ? "bg-red-600" : "bg-maroon-700"
          }`}
          style={{ width: `${Math.max(percent, day.totalKg > 0 ? 2 : 0)}%` }}
        />
      </div>
      <p
        className={`mt-1.5 text-[0.82rem] ${
          over ? "font-medium text-red-700" : "text-brown-700/55"
        }`}
      >
        {over
          ? `${formatKg(Math.abs(room))} over the daily capacity`
          : `${formatKg(room)} of room left`}
      </p>
    </div>
  );
}

function CutoffNotice({
  cutoff,
  today,
}: {
  cutoff: NonNullable<ProductionDay["cutoff"]>;
  today: string;
}) {
  const closed = cutoff.order_by < today;
  return (
    <div
      className={`flex items-start gap-2.5 border-l-2 px-4 py-3 text-[0.9rem] leading-relaxed ${
        closed
          ? "border-stone-400 bg-stone-100/70 text-stone-700"
          : "border-amber-500 bg-amber-50/70 text-amber-950"
      }`}
    >
      {closed ? (
        <CalendarDays className="mt-0.5 size-4 shrink-0" />
      ) : (
        <AlertTriangle className="mt-0.5 size-4 shrink-0" />
      )}
      <div>
        <p className="font-semibold">
          {cutoff.title} · deliveries {formatDate(cutoff.delivery_from)} to{" "}
          {formatDate(cutoff.delivery_to)}
        </p>
        <p className="mt-0.5">
          {closed
            ? `The order window closed on ${formatDate(cutoff.order_by)}. New orders for these delivery dates need a phone call.`
            : `Orders must be placed by ${formatDate(cutoff.order_by)}.`}
          {cutoff.note ? ` ${cutoff.note}` : ""}
        </p>
      </div>
    </div>
  );
}

function BoardHeading({
  number,
  label,
  title,
  id,
  action,
}: {
  number: string;
  label: string;
  title: string;
  id: string;
  action?: React.ReactNode;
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
