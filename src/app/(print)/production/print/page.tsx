import { getDeliverySheet, getSettings, isDateString } from "@/lib/data";
import { requireProfile } from "@/lib/auth/server";
import { formatDate, todayISO } from "@/lib/dates";
import { PrintToolbar } from "@/components/orders/print-toolbar";
import { DeliverySheetDocument } from "@/components/production/delivery-sheet";

export const metadata = {
  title: "Delivery sheet",
};

export const dynamic = "force-dynamic";

export default async function DeliverySheetPrintPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireProfile();
  const params = await searchParams;
  const dateParam = Array.isArray(params.date) ? params.date[0] : params.date;
  const date = dateParam && isDateString(dateParam) ? dateParam : todayISO();

  const [sheet, { settings, logoUrl }] = await Promise.all([
    getDeliverySheet(date),
    getSettings(),
  ]);

  return (
    <div className="min-h-dvh bg-cream-200/70 pb-10 print:bg-white print:pb-0">
      <PrintToolbar
        backHref={`/production?date=${date}`}
        title={`Delivery sheet · ${formatDate(date)}`}
      />
      <div className="px-2 py-5 print:p-0">
        <DeliverySheetDocument
          sheet={sheet}
          settings={settings}
          logoUrl={logoUrl}
        />
      </div>
    </div>
  );
}
