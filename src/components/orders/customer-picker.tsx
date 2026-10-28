"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  Loader2,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  Search,
  UserRound,
  UsersRound,
} from "lucide-react";
import { Field, Input, Textarea } from "@/components/ui/field";
import { OrderStatusBadge } from "@/components/ui/badge";
import { formatDate } from "@/lib/dates";
import {
  displayPhone,
  formatINR,
  formatKg,
  telHref,
  whatsappHref,
} from "@/lib/utils";
import type { CustomerWithStats, OrderStatus } from "@/types";

export type CustomerDraft = {
  name: string;
  mobile: string;
  whatsapp: string;
  address: string;
  notes: string;
};

type CustomerHistoryOrder = {
  id: string;
  order_number: string;
  order_date: string;
  delivery_date: string;
  status: OrderStatus;
  total: number;
  total_kg: number;
  product_names: string;
};

type SearchState = {
  results: CustomerWithStats[];
  loading: boolean;
  error: string | null;
  open: boolean;
  highlighted: number;
};

export function CustomerPicker({
  mode,
  selectedCustomerId,
  values,
  onChange,
  onSelectCustomer,
  onClearCustomer,
  onChangeMode,
  onStartNewCustomer,
  errors,
  disabled,
}: {
  mode: "existing" | "new";
  selectedCustomerId: string | null;
  values: CustomerDraft;
  onChange: (patch: Partial<CustomerDraft>) => void;
  onSelectCustomer: (customer: CustomerWithStats, prefill: CustomerDraft) => void;
  onClearCustomer: () => void;
  onChangeMode: (mode: "existing" | "new") => void;
  onStartNewCustomer: (prefill: Partial<CustomerDraft>) => void;
  errors: Record<string, string>;
  disabled?: boolean;
}) {
  const listboxId = useId();
  const searchRef = useRef<HTMLInputElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState<SearchState>({
    results: [],
    loading: false,
    error: null,
    open: false,
    highlighted: -1,
  });
  const [selected, setSelected] = useState<CustomerWithStats | null>(null);
  const [history, setHistory] = useState<CustomerHistoryOrder[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const hasSelection = mode === "existing" && Boolean(selectedCustomerId);

  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      if (
        wrapRef.current &&
        !wrapRef.current.contains(event.target as Node)
      ) {
        setSearch((current) => ({ ...current, open: false }));
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  useEffect(() => {
    if (!search.open) return;
    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      setSearch((current) => ({ ...current, loading: true, error: null }));
      try {
        const response = await fetch(
          `/api/customers/search?q=${encodeURIComponent(query)}&limit=8`,
          { signal: controller.signal },
        );
        if (!response.ok) throw new Error("Search failed");
        const data = (await response.json()) as {
          customers: CustomerWithStats[];
        };
        setSearch((current) => ({
          ...current,
          results: data.customers ?? [],
          loading: false,
          highlighted: data.customers?.length ? 0 : -1,
        }));
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
        setSearch((current) => ({
          ...current,
          loading: false,
          error: "Could not search clients. Try again.",
        }));
      }
    }, 260);

    return () => {
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, [query, search.open]);

  useEffect(() => {
    if (!selectedCustomerId) {
      setSelected(null);
      setHistory([]);
      return;
    }

    let active = true;
    setHistoryLoading(true);
    fetch(`/api/customers/${selectedCustomerId}`)
      .then((response) => {
        if (!response.ok) throw new Error("History failed");
        return response.json() as Promise<{
          customer: CustomerWithStats;
          orders: CustomerHistoryOrder[];
        }>;
      })
      .then((data) => {
        if (!active) return;
        setSelected(data.customer);
        setHistory(data.orders ?? []);
      })
      .catch(() => {
        if (!active) return;
        setHistory([]);
      })
      .finally(() => {
        if (active) setHistoryLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedCustomerId]);

  const selectCustomer = useCallback(
    (customer: CustomerWithStats) => {
      const prefill: CustomerDraft = {
        name: customer.name,
        mobile: customer.mobile,
        whatsapp: customer.whatsapp ?? "",
        address: customer.address ?? "",
        notes: customer.notes ?? "",
      };
      setSelected(customer);
      setSearch({
        results: [],
        loading: false,
        error: null,
        open: false,
        highlighted: -1,
      });
      setQuery("");
      onSelectCustomer(customer, prefill);
    },
    [onSelectCustomer],
  );

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setSearch((current) => ({ ...current, open: false }));
      return;
    }
    if (!search.open) {
      if (event.key === "ArrowDown") {
        setSearch((current) => ({ ...current, open: true }));
      }
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setSearch((current) => ({
        ...current,
        highlighted: Math.min(
          current.highlighted + 1,
          current.results.length - 1,
        ),
      }));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setSearch((current) => ({
        ...current,
        highlighted: Math.max(current.highlighted - 1, 0),
      }));
    } else if (event.key === "Enter") {
      if (search.results[search.highlighted]) {
        event.preventDefault();
        selectCustomer(search.results[search.highlighted]);
      }
    }
  }

  function startNew() {
    const trimmed = query.trim();
    const looksLikePhone = /^[\d+\-\s()]{7,}$/.test(trimmed);
    onStartNewCustomer(
      looksLikePhone ? { mobile: trimmed } : trimmed ? { name: trimmed } : {},
    );
    setQuery("");
    setSearch((current) => ({ ...current, open: false }));
  }

  return (
    <div className="space-y-4">
      {hasSelection ? (
        <div className="rounded-lg border border-maroon-900/15 bg-cream-50 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full border border-gold-500/30 bg-white font-display text-base font-semibold text-maroon-800">
                {values.name
                  ? values.name
                      .trim()
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((part) => part[0]?.toUpperCase())
                      .join("")
                  : "?"}
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-display text-base font-semibold text-maroon-900">
                    {values.name}
                  </p>
                  <span className="inline-flex items-center gap-1 rounded-[2px] border border-leaf-500/50 px-1.5 py-0.5 text-[0.72rem] font-semibold uppercase tracking-[0.06em] text-leaf-600">
                    <Check className="size-2.5" /> Existing client
                  </span>
                </div>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-brown-700/65">
                  <span className="inline-flex items-center gap-1">
                    <Phone className="size-3" /> {displayPhone(values.mobile)}
                  </span>
                  {selected ? (
                    <>
                      <span>
                        {selected.total_orders}{" "}
                        {selected.total_orders === 1 ? "order" : "orders"}
                      </span>
                      <span>{formatKg(selected.total_kg)}</span>
                      <span>{formatINR(selected.total_spent)}</span>
                    </>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-brown-700/40">
                      <Loader2 className="size-3 animate-spin" /> loading history
                    </span>
                  )}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <Link
                href={`/customers/${selectedCustomerId}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-gold-500/25 bg-white/80 px-2.5 text-[0.8rem] font-semibold text-maroon-700 hover:bg-gold-50"
              >
                Profile <ArrowUpRight className="size-3" />
              </Link>
              <button
                type="button"
                onClick={() => {
                  onClearCustomer();
                  setSelected(null);
                  setTimeout(() => searchRef.current?.focus(), 50);
                }}
                className="min-h-8 rounded-lg px-2.5 text-[0.8rem] font-semibold text-brown-700/70 hover:bg-cream-200"
              >
                Change
              </button>
            </div>
          </div>

          {values.address ? (
            <p className="mt-3 flex items-start gap-1.5 border-t border-gold-500/15 pt-2.5 text-[0.88rem] leading-relaxed text-brown-700/65">
              <MapPin className="mt-0.5 size-3 shrink-0" />
              {values.address}
            </p>
          ) : null}

          {historyLoading ? (
            <div className="mt-3 flex items-center gap-2 text-[0.88rem] text-brown-700/45">
              <Loader2 className="size-3 animate-spin" /> Loading previous orders…
            </div>
          ) : history.length > 0 ? (
            <div className="mt-3 border-t border-gold-500/15 pt-2.5">
              <div className="mb-1.5 flex items-center justify-between">
                <p className="text-[0.78rem] font-semibold text-brown-700/55">
                  Previous orders
                </p>
                <Link
                  href={`/customers/${selectedCustomerId}`}
                  target="_blank"
                  className="text-[0.78rem] font-semibold text-maroon-700 hover:underline"
                >
                  View all
                </Link>
              </div>
              <ul className="space-y-1">
                {history.slice(0, 3).map((order) => (
                  <li key={order.id}>
                    <Link
                      href={`/orders/${order.id}`}
                      target="_blank"
                      className="group flex items-center gap-2 rounded-lg px-1.5 py-1 text-[0.88rem] transition hover:bg-white/70"
                    >
                      <span className="font-semibold text-maroon-800">
                        <span className="font-mono text-[0.82rem]">{order.order_number}</span>
                      </span>
                      <span className="text-brown-700/45">
                        {formatDate(order.order_date)}
                      </span>
                      <span className="truncate text-brown-700/55">
                        {order.product_names}
                      </span>
                      <span className="ml-auto shrink-0 font-semibold tabular-nums text-brown-800">
                        {formatINR(order.total)}
                      </span>
                      <OrderStatusBadge
                        status={order.status}
                        className="shrink-0 scale-90"
                      />
                      <ChevronRight className="size-3 text-brown-700/20 group-hover:text-gold-600" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="mt-3 border-t border-gold-500/15 pt-2.5 text-[0.88rem] text-brown-700/45">
              No previous orders for this client.
            </p>
          )}
        </div>
      ) : null}

      {!hasSelection ? (
        <div>
          <div className="mb-3 flex flex-wrap items-center gap-1.5 rounded-lg border border-cream-300 bg-cream-100/70 p-1">
            <button
              type="button"
              onClick={() => {
                onChangeMode("existing");
                setTimeout(() => searchRef.current?.focus(), 50);
              }}
              className={`flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition ${
                mode === "existing"
                  ? "border border-maroon-900/15 bg-cream-50 text-maroon-900"
                  : "text-brown-700/60 hover:text-brown-800"
              }`}
              aria-pressed={mode === "existing"}
            >
              <Search className="size-3.5" /> Find existing client
            </button>
            <button
              type="button"
              onClick={() => onChangeMode("new")}
              className={`flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition ${
                mode === "new"
                  ? "border border-maroon-900/15 bg-cream-50 text-maroon-900"
                  : "text-brown-700/60 hover:text-brown-800"
              }`}
              aria-pressed={mode === "new"}
            >
              <Plus className="size-3.5" /> New client
            </button>
          </div>

          {mode === "existing" ? (
            <div ref={wrapRef} className="relative">
              <label
                htmlFor="client-search"
                className="mb-1.5 block text-[0.9rem] font-semibold text-brown-700"
              >
                Search name or mobile number
              </label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-brown-700/40"
                  aria-hidden="true"
                />
                <input
                  ref={searchRef}
                  id="client-search"
                  role="combobox"
                  aria-autocomplete="list"
                  aria-expanded={search.open}
                  aria-controls={listboxId}
                  aria-activedescendant={
                    search.open && search.highlighted >= 0
                      ? `${listboxId}-option-${search.highlighted}`
                      : undefined
                  }
                  value={query}
                  disabled={disabled}
                  onChange={(event) => setQuery(event.target.value)}
                  onFocus={() =>
                    setSearch((current) => ({ ...current, open: true }))
                  }
                  onKeyDown={handleKeyDown}
                  placeholder="Start typing a name or mobile number…"
                  className="input-base pl-10 pr-10"
                  autoComplete="off"
                />
                {search.loading ? (
                  <Loader2 className="absolute right-3.5 top-1/2 size-4 -translate-y-1/2 animate-spin text-gold-600" />
                ) : null}
              </div>

              {search.open ? (
                <div className="absolute left-0 right-0 top-full z-40 mt-1.5 overflow-hidden rounded-lg border border-maroon-900/20 bg-cream-50 shadow-[var(--shadow-float)]">
                  <div className="flex items-center justify-between border-b border-cream-200 bg-cream-100/70 px-3 py-2">
                    <p className="text-[0.78rem] font-medium text-brown-700/55">
                      {query ? "Search results" : "Recent clients"}
                    </p>
                    <button
                      type="button"
                      onClick={startNew}
                      className="inline-flex items-center gap-1 text-[0.78rem] font-semibold text-maroon-700 hover:underline"
                    >
                      <Plus className="size-3" /> New client
                    </button>
                  </div>

                  {search.error ? (
                    <p className="px-3 py-4 text-xs text-red-700">
                      {search.error}
                    </p>
                  ) : search.results.length === 0 && !search.loading ? (
                    <div className="px-3 py-5 text-center">
                      <UsersRound className="mx-auto size-6 text-gold-600/60" />
                      <p className="mt-2 text-xs font-medium text-brown-700">
                        No client found
                      </p>
                      <p className="mt-0.5 text-[0.8rem] text-brown-700/50">
                        Try a mobile number, or add them as a new client.
                      </p>
                      <button
                        type="button"
                        onClick={startNew}
                        className="mt-3 inline-flex min-h-8 items-center gap-1 rounded-lg bg-maroon-800 px-3 text-[0.88rem] font-semibold text-cream-50 hover:bg-maroon-700"
                      >
                        <Plus className="size-3" /> Add new client
                      </button>
                    </div>
                  ) : (
                    <ul
                      id={listboxId}
                      role="listbox"
                      className="scroll-fade max-h-72 overflow-y-auto py-1"
                    >
                      {search.results.map((customer, index) => (
                        <li
                          key={customer.id}
                          id={`${listboxId}-option-${index}`}
                          role="option"
                          aria-selected={search.highlighted === index}
                          onMouseEnter={() =>
                            setSearch((current) => ({
                              ...current,
                              highlighted: index,
                            }))
                          }
                          onClick={() => selectCustomer(customer)}
                          className={`mx-1 flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 transition ${
                            search.highlighted === index
                              ? "bg-gold-100/80"
                              : "hover:bg-cream-100"
                          }`}
                        >
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-cream-200 text-[0.8rem] font-bold text-maroon-800">
                            {customer.name
                              .split(/\s+/)
                              .slice(0, 2)
                              .map((part) => part[0]?.toUpperCase())
                              .join("")}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-maroon-900">
                              {customer.name}
                            </p>
                            <p className="flex items-center gap-1.5 text-[0.78rem] text-brown-700/55">
                              <Phone className="size-2.5" />
                              {displayPhone(customer.mobile)}
                              {customer.last_order_date
                                ? ` · last ${formatDate(customer.last_order_date)}`
                                : ""}
                            </p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="text-[0.8rem] font-semibold tabular-nums text-brown-800">
                              {formatINR(customer.total_spent)}
                            </p>
                            <p className="text-[0.75rem] text-brown-700/40">
                              {customer.total_orders}{" "}
                              {customer.total_orders === 1 ? "order" : "orders"}
                            </p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : null}

              <p className="mt-2 flex items-center gap-1.5 text-[0.8rem] text-brown-700/45">
                <UserRound className="size-3" />
                Search by name or mobile. Previous orders appear once selected.
              </p>
            </div>
          ) : null}
        </div>
      ) : null}

      {mode === "new" ? (
        <div className="rounded-lg border border-gold-500/25 bg-cream-50/80 px-3 py-2.5 text-[0.88rem] text-brown-700/60">
          <span className="font-semibold text-maroon-800">New client</span> — this
          name and mobile number will be saved with the order for future visits.
          <button
            type="button"
            onClick={() => onChangeMode("existing")}
            className="ml-1.5 font-semibold text-maroon-700 underline decoration-gold-400 underline-offset-2 hover:text-maroon-900"
          >
            Search an existing client instead
          </button>
        </div>
      ) : null}

      {hasSelection || mode === "new" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field
            label="Client name"
            htmlFor="customer-name"
            required
            error={errors["customer.name"]}
            className="sm:col-span-2"
          >
            <Input
              id="customer-name"
              value={values.name}
              onChange={(event) => onChange({ name: event.target.value })}
              placeholder="e.g. Sunita Kulkarni"
              autoComplete="name"
              disabled={disabled}
              aria-invalid={Boolean(errors["customer.name"])}
            />
          </Field>
          <Field
            label="Mobile number"
            htmlFor="customer-mobile"
            required
            error={errors["customer.mobile"]}
          >
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-brown-700/40" />
              <Input
                id="customer-mobile"
                type="tel"
                inputMode="tel"
                value={values.mobile}
                onChange={(event) => onChange({ mobile: event.target.value })}
                placeholder="98602 24208"
                autoComplete="tel"
                className="pl-9"
                disabled={disabled}
                aria-invalid={Boolean(errors["customer.mobile"])}
              />
            </div>
          </Field>
          <Field
            label="WhatsApp number"
            htmlFor="customer-whatsapp"
            error={errors["customer.whatsapp"]}
            hint={
              <button
                type="button"
                onClick={() => onChange({ whatsapp: values.mobile })}
                className="font-semibold text-maroon-700 hover:underline"
              >
                Same as mobile
              </button>
            }
          >
            <div className="relative">
              <MessageCircle className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-brown-700/40" />
              <Input
                id="customer-whatsapp"
                type="tel"
                inputMode="tel"
                value={values.whatsapp}
                onChange={(event) => onChange({ whatsapp: event.target.value })}
                placeholder="Optional"
                className="pl-9"
                disabled={disabled}
                aria-invalid={Boolean(errors["customer.whatsapp"])}
              />
            </div>
          </Field>
          <Field
            label="Delivery address"
            htmlFor="customer-address"
            error={errors["customer.address"]}
            className="sm:col-span-2"
          >
            <Textarea
              id="customer-address"
              value={values.address}
              onChange={(event) => onChange({ address: event.target.value })}
              placeholder="Flat / building, street, area, landmark…"
              rows={2}
              disabled={disabled}
              aria-invalid={Boolean(errors["customer.address"])}
            />
          </Field>
          <Field
            label="Client notes"
            htmlFor="customer-notes"
            error={errors["customer.notes"]}
            hint="Saved with this client for future orders."
            className="sm:col-span-2"
          >
            <Textarea
              id="customer-notes"
              value={values.notes}
              onChange={(event) => onChange({ notes: event.target.value })}
              placeholder="Preferences, delivery instructions, gifting notes…"
              rows={2}
              disabled={disabled}
              aria-invalid={Boolean(errors["customer.notes"])}
            />
          </Field>
          {hasSelection ? (
            <div className="flex flex-wrap gap-2 sm:col-span-2">
              <a
                href={telHref(values.mobile)}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-maroon-900/20 px-3 text-[0.88rem] font-medium text-brown-700 hover:border-maroon-900/35 hover:bg-cream-50"
              >
                <Phone className="size-3" /> Call client
              </a>
              <a
                href={whatsappHref(values.whatsapp || values.mobile)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-maroon-900/20 px-3 text-[0.88rem] font-medium text-brown-700 hover:border-maroon-900/35 hover:bg-cream-50"
              >
                <MessageCircle className="size-3" /> WhatsApp
              </a>
            </div>
          ) : null}
        </div>
      ) : (
        <p className="rounded-lg bg-cream-100/70 px-3 py-2.5 text-[0.88rem] text-brown-700/50">
          Select a client to load their saved details, or choose{" "}
          <span className="font-semibold text-brown-800">New client</span>.
        </p>
      )}
    </div>
  );
}
