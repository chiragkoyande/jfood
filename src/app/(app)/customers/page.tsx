import type { Metadata } from "next";
import Link from "next/link";
import {
  Phone,
  Search,
  SearchX,
  UserPlus,
  UsersRound,
} from "lucide-react";
import { getCustomers } from "@/lib/data";
import { requireProfile } from "@/lib/auth/server";
import { first, formatDate } from "@/lib/dates";
import { PageHeader } from "@/components/ui/page-header";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { CustomerFormDialog } from "@/components/customers/customer-form-dialog";
import { displayPhone, formatINR, formatKg } from "@/lib/utils";
import type { CustomerWithStats } from "@/types";

export const metadata: Metadata = {
  title: "Customers",
};

export const dynamic = "force-dynamic";

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireProfile();
  const params = await searchParams;
  const q = first(params.q) ?? "";
  const page = Math.max(1, Number(first(params.page)) || 1);
  const { customers, count, pageCount } = await getCustomers({
    search: q,
    page,
  });

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Client book"
        title="Customers"
        description="Every client, their order history and the balance still due — all in one place."
        actions={
          <>
            <div className="hidden sm:block">
              <Link
                href="/orders/new"
                className={buttonClasses({ variant: "outline" })}
              >
                <UserPlus className="size-4" /> New order
              </Link>
            </div>
            <CustomerFormDialog />
          </>
        }
      />

      <form
        method="get"
        className="paper-panel flex flex-col gap-2 rounded-[10px] p-3 sm:flex-row sm:items-center sm:p-3.5"
        role="search"
      >
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-brown-700/40"
            aria-hidden="true"
          />
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Search by name or mobile number…"
            className="input-base pl-10"
            aria-label="Search customers"
          />
        </div>
        <button
          type="submit"
          className={buttonClasses({ variant: "primary", className: "sm:w-auto" })}
        >
          Search
        </button>
        {q ? (
          <Link
            href="/customers"
            className={buttonClasses({ variant: "ghost", size: "md" })}
          >
            Clear
          </Link>
        ) : null}
      </form>

      <p className="text-[0.88rem] text-brown-700/50">
        <span className="font-semibold text-brown-800">
          {count.toLocaleString("en-IN")}
        </span>{" "}
        {count === 1 ? "customer" : "customers"}
        {q ? ` matching “${q}”` : ""}
      </p>

      <Card className="overflow-hidden">
        {customers.length === 0 ? (
          <EmptyState
            icon={
              q ? (
                <SearchX className="size-6" />
              ) : (
                <UsersRound className="size-6" />
              )
            }
            title={q ? "No customers found" : "No customers yet"}
            description={
              q
                ? "Try a different name or mobile number."
                : "Customers are added automatically with each order, or add one here."
            }
            action={
              q ? (
                <Link
                  href="/customers"
                  className={buttonClasses({ variant: "outline", size: "sm" })}
                >
                  Clear search
                </Link>
              ) : (
                <CustomerFormDialog label="Add first customer" size="sm" />
              )
            }
          />
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Customer</th>
                    <th scope="col" className="text-right">
                      Orders
                    </th>
                    <th scope="col">Last order</th>
                    <th scope="col" className="text-right">
                      Total kg
                    </th>
                    <th scope="col" className="text-right">
                      Lifetime value
                    </th>
                    <th scope="col" className="text-right">
                      Balance
                    </th>
                    <th scope="col" className="text-right">
                      <span className="sr-only">Open</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((customer) => (
                    <tr key={customer.id}>
                      <td>
                        <div className="flex items-center gap-2.5">
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-gold-500/20 bg-cream-100 text-[0.8rem] font-bold text-maroon-800">
                            {initials(customer.name)}
                          </span>
                          <div className="min-w-0">
                            <Link
                              href={`/customers/${customer.id}`}
                              className="font-semibold text-maroon-900 hover:underline"
                            >
                              {customer.name}
                            </Link>
                            <p className="text-[0.8rem] text-brown-700/45">
                              {displayPhone(customer.mobile)}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="text-right tabular-nums">
                        <span className="font-semibold text-brown-900">
                          {customer.total_orders}
                        </span>
                        {customer.active_orders > 0 ? (
                          <p className="text-[0.78rem] text-leaf-600">
                            {customer.active_orders} active
                          </p>
                        ) : null}
                      </td>
                      <td className="text-[0.9rem] text-brown-700/70">
                        {customer.last_order_date
                          ? formatDate(customer.last_order_date)
                          : "—"}
                      </td>
                      <td className="text-right text-[0.92rem] tabular-nums">
                        {formatKg(customer.total_kg)}
                      </td>
                      <td className="text-right font-semibold tabular-nums text-maroon-900">
                        {formatINR(customer.total_spent)}
                      </td>
                      <td className="text-right">
                        <span
                          className={`text-[0.92rem] font-semibold tabular-nums ${
                            Number(customer.total_remaining) > 0
                              ? "text-red-700"
                              : "text-emerald-700"
                          }`}
                        >
                          {Number(customer.total_remaining) > 0
                            ? formatINR(customer.total_remaining)
                            : "Clear"}
                        </span>
                      </td>
                      <td className="text-right">
                        <Link
                          href={`/customers/${customer.id}`}
                          className="inline-flex min-h-8 items-center rounded-lg border border-gold-500/25 bg-white/80 px-2.5 text-[0.8rem] font-semibold text-maroon-700 hover:bg-gold-50"
                        >
                          Open
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-cream-200 md:hidden">
              {customers.map((customer) => (
                <CustomerMobileCard key={customer.id} customer={customer} />
              ))}
            </div>
          </>
        )}
      </Card>

      {customers.length > 0 ? (
        <Pagination
          page={page}
          pageCount={pageCount}
          total={count}
          label="customers"
        />
      ) : null}
    </div>
  );
}

function CustomerMobileCard({ customer }: { customer: CustomerWithStats }) {
  return (
    <article className="px-4 py-4">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-gold-500/20 bg-cream-100 text-xs font-bold text-maroon-800">
          {initials(customer.name)}
        </span>
        <div className="min-w-0 flex-1">
          <Link
            href={`/customers/${customer.id}`}
            className="block truncate text-sm font-semibold text-maroon-900 hover:underline"
          >
            {customer.name}
          </Link>
          <p className="mt-0.5 flex items-center gap-1 text-[0.88rem] text-brown-700/55">
            <Phone className="size-2.5" /> {displayPhone(customer.mobile)}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-mono text-[0.95rem] font-medium tabular-nums text-maroon-900">
            {formatINR(customer.total_spent)}
          </p>
          <p className="text-[0.78rem] text-brown-700/40">
            Lifetime
          </p>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg border border-cream-200 bg-cream-50/70 px-3 py-2 text-center">
        <div>
          <p className="text-[0.75rem] font-medium text-brown-700/40">
            Orders
          </p>
          <p className="mt-0.5 font-mono text-[0.82rem] font-medium text-brown-900">
            {customer.total_orders}
          </p>
        </div>
        <div>
          <p className="text-[0.75rem] font-medium text-brown-700/40">
            Total kg
          </p>
          <p className="mt-0.5 font-mono text-[0.82rem] font-medium text-brown-900">
            {formatKg(customer.total_kg)}
          </p>
        </div>
        <div>
          <p className="text-[0.75rem] font-medium text-brown-700/40">
            Balance
          </p>
          <p
            className={`mt-0.5 font-mono text-[0.82rem] font-medium ${
              Number(customer.total_remaining) > 0
                ? "text-red-700"
                : "text-emerald-700"
            }`}
          >
            {Number(customer.total_remaining) > 0
              ? formatINR(customer.total_remaining)
              : "Clear"}
          </p>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <p className="text-[0.8rem] text-brown-700/45">
          {customer.last_order_date
            ? `Last order ${formatDate(customer.last_order_date)}`
            : "No orders yet"}
        </p>
        <Link
          href={`/customers/${customer.id}`}
          className="inline-flex min-h-8 items-center rounded-lg px-2 text-[0.88rem] font-semibold text-maroon-700 hover:bg-cream-100"
        >
          View profile
        </Link>
      </div>
    </article>
  );
}

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}
