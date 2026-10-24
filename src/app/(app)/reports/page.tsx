import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Banknote,
  BarChart3,
  ClipboardList,
  Download,
  IndianRupee,
  Package,
  Printer,
  Scale,
  TrendingUp,
  WalletCards,
} from "lucide-react";
import { getReportData } from "@/lib/data";
import { requireProfile } from "@/lib/auth/server";
import { dateRangeParamString, formatDate, resolveDateRange } from "@/lib/dates";
import { PageHeader } from "@/components/ui/page-header";
import { buttonClasses } from "@/components/ui/button";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { DateRangeFilter } from "@/components/date-range-filter";
import { ProductReportTable } from "@/components/reports/product-report-table";
import { formatINR, formatKg } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Reports",
};

export const dynamic = "force-dynamic";

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireProfile();
  const params = await searchParams;
  const range = resolveDateRange(params, "month");
  const { metrics, report } = await getReportData(range);
  const rangeQuery = dateRangeParamString(range);
  const exportHref = `/api/reports/export?${rangeQuery}`;
  const printHref = `/reports/print?${rangeQuery}`;

  const activeRows = report.filter((row) => row.total_kg > 0 || row.order_count > 0);
  const averageOrderValue =
    metrics.total_orders > 0
      ? metrics.total_order_value / metrics.total_orders
      : 0;
  const collectedShare =
    metrics.total_order_value > 0
      ? Math.min(
          100,
          Math.round((metrics.total_paid / metrics.total_order_value) * 100),
        )
      : 0;
  const topProduct = activeRows.reduce<
    (typeof activeRows)[number] | null
  >((best, row) => (!best || row.total_sales > best.total_sales ? row : best), null);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Sales intelligence"
        title="Reports"
        description="Item-wise quantities, sales, payments and kitchen pipeline for any period. Figures come straight from saved orders."
        actions={
          <>
            <Link
              href={exportHref}
              className={buttonClasses({ variant: "outline", size: "md" })}
              prefetch={false}
            >
              <Download className="size-4" /> Export CSV
            </Link>
            <Link
              href={printHref}
              target="_blank"
              className={buttonClasses({ variant: "secondary", size: "md" })}
            >
              <Printer className="size-4" /> Print report
            </Link>
          </>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <DateRangeFilter defaultKey="month" />
          <span className="rounded-full border border-gold-500/25 bg-white/60 px-2.5 py-1 text-[0.66rem] font-medium text-brown-700/60">
            {range.label}
          </span>
        </div>
        <p className="text-[0.68rem] text-brown-700/50">
          {formatDate(range.from) === "—" ? "All records" : `${formatDate(range.from)} – ${formatDate(range.to)}`}
          {" · "}
          Cancelled orders excluded from sales
        </p>
      </div>

      <section
        aria-label="Report totals"
        className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6"
      >
        <StatCard
          label="Orders"
          value={metrics.total_orders.toLocaleString("en-IN")}
          sub={
            metrics.cancelled_orders > 0
              ? `${metrics.cancelled_orders} cancelled`
              : "No cancellations"
          }
          icon={ClipboardList}
          tone="maroon"
        />
        <StatCard
          label="Total kg sold"
          value={formatKg(metrics.total_kg)}
          sub="Excludes cancelled"
          icon={Scale}
        />
        <StatCard
          label="Sales value"
          value={formatINR(metrics.total_order_value)}
          sub="Before cancellations"
          icon={IndianRupee}
          tone="gold"
        />
        <StatCard
          label="Collected"
          value={formatINR(metrics.total_paid)}
          sub={`${collectedShare}% of sales value`}
          icon={Banknote}
          tone="green"
        />
        <StatCard
          label="Balance due"
          value={formatINR(metrics.total_remaining)}
          sub="Still to collect"
          icon={WalletCards}
          tone={metrics.total_remaining > 0 ? "red" : "green"}
        />
        <StatCard
          label="Average order"
          value={formatINR(averageOrderValue)}
          sub="Per non-cancelled order"
          icon={TrendingUp}
        />
      </section>

      <div className="grid gap-3 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardBody className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[0.62rem] font-bold uppercase tracking-[0.09em] text-brown-700/55">
                  Collection progress
                </p>
                <p className="mt-0.5 text-[0.68rem] text-brown-700/45">
                  {formatINR(metrics.total_paid)} collected of{" "}
                  {formatINR(metrics.total_order_value)}
                </p>
              </div>
              <p className="font-display text-xl font-semibold tabular-nums text-maroon-900">
                {collectedShare}%
              </p>
            </div>
            <div
              className="h-2.5 overflow-hidden rounded-full bg-cream-200"
              role="progressbar"
              aria-valuenow={collectedShare}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Share of sales value collected"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-gold-500 to-emerald-600 transition-all"
                style={{ width: `${collectedShare}%` }}
              />
            </div>
            <p className="text-[0.66rem] leading-relaxed text-brown-700/45">
              Payment status is derived from the amount received against each
              order. Cancelled orders are not included in these totals.
            </p>
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <p className="text-[0.62rem] font-bold uppercase tracking-[0.09em] text-brown-700/55">
              Best-selling item
            </p>
            {topProduct ? (
              <>
                <p className="mt-2 font-display text-xl font-semibold text-maroon-900">
                  {topProduct.product_name}
                </p>
                <p className="mt-1 text-[0.74rem] text-brown-700/60">
                  {formatINR(topProduct.total_sales)} from{" "}
                  {formatKg(topProduct.total_kg)} across {topProduct.order_count}{" "}
                  {topProduct.order_count === 1 ? "order" : "orders"}
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-cream-200">
                    <span
                      className="block h-full rounded-full bg-maroon-700"
                      style={{
                        width: `${
                          metrics.total_order_value > 0
                            ? Math.max(
                                4,
                                Math.round(
                                  (topProduct.total_sales /
                                    metrics.total_order_value) *
                                    100,
                                ),
                              )
                            : 0
                        }%`,
                      }}
                    />
                  </span>
                  <span className="text-[0.64rem] font-semibold text-brown-700/60">
                    {metrics.total_order_value > 0
                      ? Math.round(
                          (topProduct.total_sales /
                            metrics.total_order_value) *
                            100,
                        )
                      : 0}
                    %
                  </span>
                </div>
              </>
            ) : (
              <p className="mt-2 text-sm text-brown-700/45">
                No non-cancelled orders in this period.
              </p>
            )}
          </CardBody>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <CardHeader
          title="Item-wise summary"
          description="How every product performed in the selected period, including live kitchen stages and cancelled quantities."
          icon={<Package className="size-4" />}
          action={
            <div className="flex items-center gap-2">
              <Link
                href="/products"
                className="text-[0.7rem] font-semibold text-maroon-700 hover:underline"
              >
                Products
              </Link>
              <Link
                href={exportHref}
                className={buttonClasses({ variant: "secondary", size: "sm" })}
                prefetch={false}
              >
                <Download className="size-3.5" /> CSV
              </Link>
            </div>
          }
        />
        <ProductReportTable rows={report} showConfirmed showImage />
      </Card>

      <div className="grid gap-3 rounded-2xl border border-gold-500/20 bg-white/60 px-4 py-4 text-[0.7rem] leading-relaxed text-brown-700/60 sm:grid-cols-2">
        <p className="flex items-start gap-2">
          <BarChart3 className="mt-0.5 size-3.5 shrink-0 text-gold-700" />
          Sales and kilograms exclude cancelled orders. Cancelled quantities are
          still shown separately so nothing disappears from the record.
        </p>
        <p className="flex items-start gap-2">
          <ArrowRight className="mt-0.5 size-3.5 shrink-0 text-gold-700" />
          Date ranges use the order date, not the delivery date. Open{" "}
          <Link
            href={`/orders?${rangeQuery}`}
            className="font-semibold text-maroon-700 underline decoration-gold-400 underline-offset-2"
          >
            the order ledger
          </Link>{" "}
          for the matching orders.
        </p>
      </div>
    </div>
  );
}
