import { getAuthContext } from "@/lib/auth/server";
import { getReportData, getSettings } from "@/lib/data";
import { resolveDateRange } from "@/lib/dates";
import type { ProductReportRow } from "@/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const context = await getAuthContext();
  if (!context?.profile) {
    return new Response("Unauthorised", { status: 401 });
  }

  const url = new URL(request.url);
  const params: Record<string, string> = {};
  url.searchParams.forEach((value, key) => {
    params[key] = value;
  });

  const range = resolveDateRange(params, "month");

  try {
    const [{ report, metrics }, { settings }] = await Promise.all([
      getReportData(range),
      getSettings(),
    ]);

    const lines: string[][] = [
      ["Business", settings.business_name],
      ["Report", "Item-wise sales report"],
      ["Period", range.label],
      ["From", range.from ?? "All time"],
      ["To", range.to ?? "All time"],
      ["Generated", new Date().toISOString()],
      [],
      ["Summary"],
      ["Total orders", String(metrics.total_orders)],
      ["Cancelled orders", String(metrics.cancelled_orders)],
      ["Total kg sold (non-cancelled)", kg(metrics.total_kg)],
      ["Sales value (INR, non-cancelled)", money(metrics.total_order_value)],
      ["Collected (INR)", money(metrics.total_paid)],
      ["Balance due (INR)", money(metrics.total_remaining)],
      [],
      [
        "Product",
        "Status",
        "Orders",
        "Total kg",
        "Sales (INR)",
        "Pending kg",
        "Confirmed kg",
        "Preparing kg",
        "Ready kg",
        "Delivered kg",
        "Cancelled kg",
      ],
      ...report.map((row) => itemRow(row)),
      totalsRow(report),
      [],
      [
        "Note",
        "Cancelled orders and their kilograms are excluded from order counts, total kg and sales. Cancelled kg is shown separately.",
      ],
    ];

    const csv = `\uFEFF${lines.map((line) => line.map(csvCell).join(",")).join("\r\n")}\r\n`;
    const filename = `jagruti-foods-report-${range.from ?? "all-time"}${
      range.to && range.to !== range.from ? `-to-${range.to}` : ""
    }.csv`;

    return new Response(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch {
    return new Response("Unable to generate the report. Please try again.", {
      status: 500,
    });
  }
}

function itemRow(row: ProductReportRow): string[] {
  return [
    row.product_name,
    row.active ? "Active" : "Inactive",
    String(row.order_count),
    kg(row.total_kg),
    money(row.total_sales),
    kg(row.pending_kg),
    kg(row.confirmed_kg),
    kg(row.preparing_kg),
    kg(row.ready_kg),
    kg(row.delivered_kg),
    kg(row.cancelled_kg),
  ];
}

function totalsRow(report: ProductReportRow[]): string[] {
  const total = report.reduce(
    (acc, row) => ({
      orders: acc.orders + row.order_count,
      kg: acc.kg + row.total_kg,
      sales: acc.sales + row.total_sales,
      pending: acc.pending + row.pending_kg,
      confirmed: acc.confirmed + row.confirmed_kg,
      preparing: acc.preparing + row.preparing_kg,
      ready: acc.ready + row.ready_kg,
      delivered: acc.delivered + row.delivered_kg,
      cancelled: acc.cancelled + row.cancelled_kg,
    }),
    {
      orders: 0,
      kg: 0,
      sales: 0,
      pending: 0,
      confirmed: 0,
      preparing: 0,
      ready: 0,
      delivered: 0,
      cancelled: 0,
    },
  );

  return [
    "Total",
    "",
    String(total.orders),
    kg(total.kg),
    money(total.sales),
    kg(total.pending),
    kg(total.confirmed),
    kg(total.preparing),
    kg(total.ready),
    kg(total.delivered),
    kg(total.cancelled),
  ];
}

function kg(value: number): string {
  return Number(value).toFixed(3).replace(/\.?0+$/, "") || "0";
}

function money(value: number): string {
  return Number(value).toFixed(2);
}

function csvCell(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}
