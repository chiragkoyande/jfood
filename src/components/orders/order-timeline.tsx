import {
  CalendarClock,
  CircleCheck,
  CircleDot,
  PencilLine,
  Truck,
  Wallet,
} from "lucide-react";
import { formatDateTime } from "@/lib/dates";
import { formatINR } from "@/lib/utils";
import type { OrderEvent } from "@/types";

const EVENT_ICON = {
  created: CircleCheck,
  status: CircleDot,
  payment: Wallet,
  delivery: Truck,
  updated: PencilLine,
} as const;

const EVENT_TONE = {
  created: "text-leaf-600",
  status: "text-maroon-800",
  payment: "text-gold-700",
  delivery: "text-brown-700",
  updated: "text-brown-600",
} as const;

export function OrderTimeline({
  events,
  orderTotal,
}: {
  events: OrderEvent[];
  orderTotal?: number;
}) {
  return (
    <div className="paper-panel overflow-hidden">
      <div className="flex items-baseline justify-between gap-3 border-b border-maroon-900/10 px-4 py-3.5 sm:px-5">
        <div>
          <h2 className="font-display text-[1.15rem] font-medium leading-tight text-maroon-900">
            Order timeline
          </h2>
          <p className="mt-0.5 text-[0.85rem] text-brown-700/55">
            Booked, prepared, paid — every recorded change.
          </p>
        </div>
        <p className="font-mono text-[0.85rem] text-brown-700/50">
          {events.length} {events.length === 1 ? "entry" : "entries"}
        </p>
      </div>

      {events.length === 0 ? (
        <p className="px-4 py-6 text-[0.9rem] text-brown-700/55 sm:px-5">
          No timeline entries recorded yet.
        </p>
      ) : (
        <ol className="divide-y divide-maroon-900/8">
          {events.map((event) => {
            const Icon = EVENT_ICON[event.event_type] ?? CalendarClock;
            const tone = EVENT_TONE[event.event_type] ?? "text-brown-700";
            return (
              <li
                key={event.id}
                className="flex items-start gap-3 px-4 py-3.5 sm:px-5"
              >
                <span
                  className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full border border-maroon-900/12 bg-cream-50 ${tone}`}
                >
                  <Icon className="size-3.5" strokeWidth={1.9} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <p className="text-[0.95rem] font-medium text-brown-900">
                      {event.summary}
                    </p>
                    <p className="font-mono text-[0.78rem] text-brown-700/45">
                      {formatDateTime(event.created_at)}
                    </p>
                  </div>
                  {event.detail ? (
                    <p className="mt-0.5 text-[0.88rem] leading-relaxed text-brown-700/65">
                      {event.detail}
                    </p>
                  ) : null}
                  {event.actor_name ? (
                    <p className="mt-0.5 text-[0.78rem] text-brown-700/40">
                      by {event.actor_name}
                    </p>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {typeof orderTotal === "number" ? (
        <p className="border-t border-maroon-900/10 bg-cream-50/70 px-4 py-2.5 text-[0.8rem] text-brown-700/50 sm:px-5">
          Order value {formatINR(orderTotal)}. Payment and status changes are
          recorded automatically when saved from the portal.
        </p>
      ) : null}
    </div>
  );
}
