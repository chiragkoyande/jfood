import Link from "next/link";
import { getReportData, getSettings } from "@/lib/data";
import { requireProfile } from "@/lib/auth/server";
import { dateRangeParamString, resolveDateRange } from "@/lib/dates";
import { PrintToolbar } from "@/components/orders/print-toolbar";
import { ReportDocument } from "@/components/reports/report-document";
import { buttonClasses } from "@/components/ui/button";
import { Download } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function PrintReportPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireProfile();
  const params = await searchParams;
  const range = resolveDateRange(params, "month");
  const [{ report, metrics }, { settings, logoUrl }] = await Promise.all([
    getReportData(range),
    getSettings(),
  ]);
  const rangeQuery = dateRangeParamString(range);

  return (
    <div className="min-h-dvh bg-cream-200/70 pb-10 print:bg-white print:pb-0">
      <PrintToolbar
        backHref={`/reports?${rangeQuery}`}
        title={`Sales report · ${range.label}`}
      />
      <div className="no-print mx-auto flex max-w-[210mm] justify-end px-2 pt-2">
        <Link
          href={`/api/reports/export?${rangeQuery}`}
          prefetch={false}
          className={buttonClasses({ variant: "outline", size: "sm" })}
        >
          <Download className="size-3.5" /> Download CSV
        </Link>
      </div>
      <div className="px-2 py-3 print:p-0">
        <ReportDocument
          settings={settings}
          logoUrl={logoUrl}
          metrics={metrics}
          rows={report}
          rangeLabel={range.label}
          from={range.from}
          to={range.to}
        />
      </div>
    </div>
  );
}
