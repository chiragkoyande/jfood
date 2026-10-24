"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CalendarDays, Check } from "lucide-react";
import { RANGE_OPTIONS, ORDER_STATUSES } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/dates";
import type { RangeKey } from "@/types";

export function DateRangeFilter({
  defaultKey = "month",
}: {
  defaultKey?: RangeKey;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const rangeParam = searchParams.get("range") as RangeKey | null;
  const activeKey = RANGE_OPTIONS.some((option) => option.key === rangeParam)
    ? (rangeParam as RangeKey)
    : defaultKey;

  const [customOpen, setCustomOpen] = useState(activeKey === "custom");
  const [from, setFrom] = useState(searchParams.get("from") ?? "");
  const [to, setTo] = useState(searchParams.get("to") ?? "");
  const [error, setError] = useState<string | null>(null);

  function hrefFor(key: RangeKey) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("range", key);
    params.delete("from");
    params.delete("to");
    params.delete("page");
    return `${pathname}?${params.toString()}`;
  }

  function applyCustom() {
    if (!from || !to) {
      setError("Choose both dates.");
      return;
    }
    if (from > to) {
      setError("The start date must be before the end date.");
      return;
    }
    const params = new URLSearchParams(searchParams.toString());
    params.set("range", "custom");
    params.set("from", from);
    params.set("to", to);
    params.delete("page");
    setError(null);
    setCustomOpen(false);
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <div className="relative flex flex-wrap items-center gap-1.5">
      <span className="mr-1 hidden items-center gap-1.5 text-[0.68rem] font-bold uppercase tracking-[0.08em] text-brown-700/70 sm:flex">
        <CalendarDays className="size-3.5 text-gold-600" aria-hidden="true" />
        Period
      </span>
      {RANGE_OPTIONS.map((option) => {
        const active = activeKey === option.key;
        if (option.key === "custom") {
          return (
            <button
              key={option.key}
              type="button"
              onClick={() => setCustomOpen((value) => !value)}
              aria-expanded={customOpen}
              className={cn(
                "min-h-8 rounded-full border px-3 py-1 text-[0.72rem] font-semibold transition",
                active
                  ? "border-maroon-800 bg-maroon-800 text-cream-50 shadow-sm"
                  : "border-gold-500/30 bg-white/70 text-brown-700 hover:border-gold-500/60 hover:bg-gold-50",
              )}
            >
              Custom
            </button>
          );
        }
        return (
          <Link
            key={option.key}
            href={hrefFor(option.key)}
            className={cn(
              "min-h-8 rounded-full border px-3 py-1 text-[0.72rem] font-semibold transition",
              active
                ? "border-maroon-800 bg-maroon-800 text-cream-50 shadow-sm"
                : "border-gold-500/30 bg-white/70 text-brown-700 hover:border-gold-500/60 hover:bg-gold-50",
            )}
            aria-current={active ? "date" : undefined}
          >
            {option.label}
          </Link>
        );
      })}

      {customOpen ? (
        <div className="absolute right-0 top-full z-30 mt-2 w-[min(20rem,calc(100vw-2rem))] rounded-xl border border-gold-500/30 bg-cream-50 p-4 shadow-xl">
          <p className="mb-3 font-display text-sm font-semibold text-maroon-900">
            Choose a date range
          </p>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-[0.66rem] font-bold uppercase tracking-wide text-brown-700">
              From
              <input
                type="date"
                value={from}
                max={to || undefined}
                onChange={(event) => setFrom(event.target.value)}
                className="input-base mt-1 min-h-9 px-2 py-1 text-xs"
              />
            </label>
            <label className="text-[0.66rem] font-bold uppercase tracking-wide text-brown-700">
              To
              <input
                type="date"
                value={to}
                min={from || undefined}
                onChange={(event) => setTo(event.target.value)}
                className="input-base mt-1 min-h-9 px-2 py-1 text-xs"
              />
            </label>
          </div>
          {activeKey === "custom" &&
          searchParams.get("from") &&
          searchParams.get("to") ? (
            <p className="mt-2 flex items-center gap-1 text-[0.68rem] text-brown-700/65">
              <Check className="size-3 text-emerald-600" />
              Showing{" "}
              {formatDate(searchParams.get("from")!)} –{" "}
              {formatDate(searchParams.get("to")!)}
            </p>
          ) : null}
          {error ? (
            <p className="mt-2 text-xs font-medium text-red-700">{error}</p>
          ) : null}
          <div className="mt-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setCustomOpen(false);
                setError(null);
              }}
              className="rounded-lg px-3 py-1.5 text-xs font-semibold text-brown-700 hover:bg-cream-200"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={applyCustom}
              className="rounded-lg bg-maroon-800 px-3 py-1.5 text-xs font-semibold text-cream-50 hover:bg-maroon-700"
            >
              Apply range
            </button>
          </div>
        </div>
      ) : null}

      <span className="sr-only" aria-live="polite">
        {ORDER_STATUSES.length && activeKey ? `Active period: ${activeKey}` : ""}
      </span>
    </div>
  );
}
