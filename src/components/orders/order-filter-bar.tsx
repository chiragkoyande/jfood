"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { ORDER_STATUS_META, PAYMENT_STATUS_META } from "@/lib/constants";
import { ORDER_STATUSES, PAYMENT_STATUSES } from "@/lib/constants";
import { buttonClasses } from "@/components/ui/button";

export function OrderFilterBar({
  products,
}: {
  products: { id: string; name: string }[];
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const q = searchParams.get("q") ?? "";
  const status = searchParams.get("status") ?? "";
  const payment = searchParams.get("payment") ?? "";
  const product = searchParams.get("product") ?? "";
  const range = searchParams.get("range") ?? "all";
  const from = searchParams.get("from") ?? "";
  const to = searchParams.get("to") ?? "";
  const hasFilters = Boolean(q || status || payment || product);

  return (
    <form
      method="get"
      action={pathname}
      className="paper-panel rounded-[10px] p-3 sm:p-3.5"
      role="search"
      aria-label="Filter orders"
    >
      <input type="hidden" name="range" value={range} />
      {range === "custom" ? (
        <>
          <input type="hidden" name="from" value={from} />
          <input type="hidden" name="to" value={to} />
        </>
      ) : null}

      <div className="grid gap-2 md:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.1fr)_auto]">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-brown-700/40"
            aria-hidden="true"
          />
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Search order no., client, mobile, product or staff…"
            className="input-base pl-10"
            aria-label="Search orders"
          />
        </div>

        <select
          name="status"
          defaultValue={status}
          aria-label="Filter by order status"
          className="input-base"
          onChange={(event) => event.currentTarget.form?.requestSubmit()}
        >
          <option value="">All statuses</option>
          {ORDER_STATUSES.map((value) => (
            <option key={value} value={value}>
              {ORDER_STATUS_META[value].label}
            </option>
          ))}
        </select>

        <select
          name="payment"
          defaultValue={payment}
          aria-label="Filter by payment status"
          className="input-base"
          onChange={(event) => event.currentTarget.form?.requestSubmit()}
        >
          <option value="">All payments</option>
          {PAYMENT_STATUSES.map((value) => (
            <option key={value} value={value}>
              {PAYMENT_STATUS_META[value].label}
            </option>
          ))}
        </select>

        <select
          name="product"
          defaultValue={product}
          aria-label="Filter by product"
          className="input-base"
          onChange={(event) => event.currentTarget.form?.requestSubmit()}
        >
          <option value="">All products</option>
          {products.map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-2">
          <button
            type="submit"
            className={buttonClasses({
              variant: "primary",
              size: "md",
              className: "flex-1 md:flex-none",
            })}
          >
            <SlidersHorizontal className="size-3.5" /> Apply
          </button>
          {hasFilters ? (
            <Link
              href={`/orders?range=${range}${
                range === "custom" && from && to
                  ? `&from=${from}&to=${to}`
                  : ""
              }`}
              className={buttonClasses({
                variant: "ghost",
                size: "icon",
                className: "shrink-0",
              })}
              aria-label="Clear search and filters"
              title="Clear filters"
            >
              <X className="size-4" />
            </Link>
          ) : null}
        </div>
      </div>
    </form>
  );
}
