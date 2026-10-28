import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Clock3,
  Inbox as InboxIcon,
  MapPin,
  MessageCircle,
  Phone,
  Send,
  ShoppingBasket,
} from "lucide-react";
import { getOrderRequests } from "@/lib/data";
import { requireProfile } from "@/lib/auth/server";
import { formatDate, formatDateTime, todayISO } from "@/lib/dates";
import { PageHeader } from "@/components/ui/page-header";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { RequestActions } from "@/components/requests/request-actions";
import {
  cn,
  displayPhone,
  formatINR,
  formatKg,
  telHref,
  whatsappHref,
} from "@/lib/utils";
import type { OrderRequest } from "@/types";

export const metadata: Metadata = {
  title: "Order inbox",
};

export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<OrderRequest["status"], string> = {
  new: "New",
  contacted: "Contacted",
  converted: "Converted",
  dismissed: "Dismissed",
};

const STATUS_STAMP: Record<OrderRequest["status"], string> = {
  new: "border-maroon-800 text-maroon-800",
  contacted: "border-gold-700 text-gold-800",
  converted: "border-leaf-600 text-leaf-600",
  dismissed: "border-stone-500 text-stone-600",
};

export default async function InboxPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireProfile();
  const params = await searchParams;
  const viewParam = Array.isArray(params.view) ? params.view[0] : params.view;
  const view =
    viewParam === "contacted" ||
    viewParam === "converted" ||
    viewParam === "dismissed" ||
    viewParam === "all"
      ? viewParam
      : "new";

  const requests = await getOrderRequests();
  const counts = {
    new: requests.filter((request) => request.status === "new").length,
    contacted: requests.filter((request) => request.status === "contacted")
      .length,
    converted: requests.filter((request) => request.status === "converted")
      .length,
    dismissed: requests.filter((request) => request.status === "dismissed")
      .length,
  };

  const visible =
    view === "all"
      ? requests
      : requests.filter((request) => request.status === view);

  const filters = [
    { key: "new", label: "New", count: counts.new },
    { key: "contacted", label: "Contacted", count: counts.contacted },
    { key: "converted", label: "Converted", count: counts.converted },
    { key: "dismissed", label: "Dismissed", count: counts.dismissed },
    { key: "all", label: "All", count: requests.length },
  ] as const;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Online inbox"
        title="Order requests"
        description="Requests sent from the public form. Nothing becomes an order until you convert it and save."
        actions={
          <>
            <Link
              href="/request"
              target="_blank"
              className={buttonClasses({ variant: "outline", size: "md" })}
            >
              <Send className="size-4" /> Public form
            </Link>
            <Link
              href="/orders/new"
              className={buttonClasses({ variant: "primary", size: "md" })}
            >
              Manual order
            </Link>
          </>
        }
      />

      <section
        aria-label="Request figures"
        className="grid grid-cols-2 gap-3 lg:grid-cols-4"
      >
        <Figure label="Waiting" value={counts.new} note="Not contacted yet" />
        <Figure label="Contacted" value={counts.contacted} note="In conversation" />
        <Figure label="Converted" value={counts.converted} note="Became orders" />
        <Figure
          label="Dismissed"
          value={counts.dismissed}
          note="No order placed"
        />
      </section>

      <section aria-labelledby="requests-heading">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 font-mono text-[0.9rem] font-medium text-gold-700">
              <span>01</span>
              <span className="h-px w-5 bg-gold-500/60" aria-hidden="true" />
              <span>Request desk</span>
            </p>
            <h2
              id="requests-heading"
              className="mt-1 font-display text-[1.55rem] font-medium leading-tight text-maroon-900"
            >
              {view === "new"
                ? "Waiting for a call"
                : view === "all"
                  ? "Every request"
                  : `${STATUS_LABEL[view]} requests`}
            </h2>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {filters.map((filter) => (
              <Link
                key={filter.key}
                href={
                  filter.key === "new"
                    ? "/inbox"
                    : `/inbox?view=${filter.key}`
                }
                aria-current={view === filter.key ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-9 items-center gap-1.5 rounded-md border px-3 text-[0.88rem] font-medium transition-colors",
                  view === filter.key
                    ? "border-maroon-800 bg-maroon-800 text-cream-50"
                    : "border-maroon-900/15 bg-cream-50/60 text-brown-700 hover:border-maroon-900/30",
                )}
              >
                {filter.label}
                <span
                  className={cn(
                    "font-mono text-[0.82rem]",
                    view === filter.key
                      ? "text-gold-200/80"
                      : "text-brown-700/45",
                  )}
                >
                  {filter.count}
                </span>
              </Link>
            ))}
          </div>
        </div>

        <div className="mt-3">
          {visible.length === 0 ? (
            <div className="paper-panel overflow-hidden">
              <EmptyState
                icon={<InboxIcon className="size-6" />}
                title={
                  view === "new"
                    ? "No new requests"
                    : "Nothing in this view"
                }
                description="When a customer sends the public request form, it lands here with their items and mobile number."
                action={
                  <Link
                    href="/request"
                    target="_blank"
                    className={buttonClasses({ variant: "secondary", size: "sm" })}
                  >
                    <Send className="size-3.5" /> Open the public form
                  </Link>
                }
              />
            </div>
          ) : (
            <ul className="space-y-3">
              {visible.map((request) => (
                <RequestCard key={request.id} request={request} />
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}

function RequestCard({ request }: { request: OrderRequest }) {
  const today = todayISO();
  const estimate = request.items.reduce(
    (sum, item) => sum + item.quantity_kg * item.price_per_kg,
    0,
  );
  const totalKg = request.items.reduce(
    (sum, item) => sum + item.quantity_kg,
    0,
  );
  const isConverted = request.status === "converted";
  const requestedDate = request.delivery_date;

  return (
    <li className="paper-panel overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-maroon-900/10 px-4 py-3.5 sm:px-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-mono text-[0.85rem] text-brown-700/50">
              {request.request_number}
            </p>
            <span
              className={`rounded-[3px] border px-2 py-[0.2rem] text-[0.7rem] font-bold uppercase leading-normal tracking-[0.07em] ${STATUS_STAMP[request.status]}`}
            >
              {STATUS_LABEL[request.status]}
            </span>
          </div>
          <h3 className="mt-1 font-display text-[1.2rem] font-medium leading-tight text-maroon-900">
            {request.customer_name}
          </h3>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.88rem] text-brown-700/60">
            <a
              href={telHref(request.customer_mobile)}
              className="inline-flex items-center gap-1.5 hover:text-maroon-800"
            >
              <Phone className="size-3" /> {displayPhone(request.customer_mobile)}
            </a>
            {request.customer_address ? (
              <span className="inline-flex min-w-0 items-start gap-1.5">
                <MapPin className="mt-0.5 size-3 shrink-0" />
                <span className="line-clamp-1">{request.customer_address}</span>
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1.5">
              <Clock3 className="size-3" />
              {formatDateTime(request.created_at)}
            </span>
          </p>
        </div>

        <div className="shrink-0 text-right">
          <p className="font-mono text-[1.05rem] font-medium text-maroon-900">
            {formatINR(estimate)}
          </p>
          <p className="text-[0.8rem] text-brown-700/45">
            approx. · {formatKg(totalKg)}
          </p>
          {requestedDate ? (
            <p
              className={`mt-1 inline-flex items-center gap-1 text-[0.82rem] ${
                requestedDate < today && !isConverted
                  ? "text-red-700"
                  : "text-brown-700/60"
              }`}
            >
              <CalendarDays className="size-3" />
              {formatDate(requestedDate)}
            </p>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 px-4 py-4 sm:px-5 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
        <div className="min-w-0">
          <p className="text-[0.78rem] font-medium text-brown-700/45">
            Requested items
          </p>
          {request.items.length === 0 ? (
            <p className="mt-1 text-[0.9rem] text-brown-700/50">
              No items recorded.
            </p>
          ) : (
            <ul className="mt-1.5 grid gap-1 sm:grid-cols-2">
              {request.items.map((item, index) => (
                <li
                  key={`${item.product_id}-${index}`}
                  className="flex items-baseline justify-between gap-3 text-[0.9rem]"
                >
                  <span className="min-w-0 truncate text-brown-800">
                    <ShoppingBasket className="mr-1.5 inline size-3 text-gold-700" />
                    {item.product_name}
                  </span>
                  <span className="shrink-0 font-mono text-[0.85rem] text-brown-700/65">
                    {formatKg(item.quantity_kg)}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {request.note ? (
            <p className="mt-2.5 rounded-md border border-maroon-900/10 bg-cream-100/60 px-3 py-2 text-[0.88rem] leading-relaxed text-brown-700/70">
              <span className="font-medium text-brown-800">Note:</span>{" "}
              {request.note}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col items-start gap-2 md:items-end">
          <div className="flex flex-wrap items-center gap-2">
            {!isConverted ? (
              <Link
                href={`/orders/new?request=${request.id}`}
                className={buttonClasses({ variant: "primary", size: "sm" })}
              >
                Create order <ArrowRight className="size-3.5" />
              </Link>
            ) : request.order_id ? (
              <Link
                href={`/orders/${request.order_id}`}
                className={buttonClasses({ variant: "secondary", size: "sm" })}
              >
                Open order <ArrowRight className="size-3.5" />
              </Link>
            ) : (
              <span className="rounded-[3px] border border-leaf-600/60 px-2 py-1 text-[0.78rem] font-medium text-leaf-600">
                Converted
              </span>
            )}

            <a
              href={whatsappHref(
                request.customer_whatsapp || request.customer_mobile,
                `Namaste ${request.customer_name}, this is Jagruti Foods about your request ${request.request_number}. Are the items below correct? ${request.items
                  .map(
                    (item) =>
                      `${item.product_name} ${item.quantity_kg} kg`,
                  )
                  .join(", ")}.`,
              )}
              target="_blank"
              rel="noreferrer"
              className={buttonClasses({ variant: "outline", size: "sm" })}
            >
              <MessageCircle className="size-3.5" /> WhatsApp
            </a>
          </div>

          <RequestActions requestId={request.id} status={request.status} />
        </div>
      </div>
    </li>
  );
}

function Figure({
  label,
  value,
  note,
}: {
  label: string;
  value: number;
  note: string;
}) {
  return (
    <div className="paper-panel p-4">
      <p className="text-[0.85rem] text-brown-700/60">{label}</p>
      <p className="mt-1.5 font-mono text-[1.5rem] font-medium leading-none tracking-[-0.04em] text-maroon-900">
        {value}
      </p>
      <p className="mt-1.5 text-[0.82rem] text-brown-700/45">{note}</p>
    </div>
  );
}
