import { notFound } from "next/navigation";
import { getOrderDetails, getSettings, isUuid } from "@/lib/data";
import { requireProfile } from "@/lib/auth/server";
import { PrintDocument } from "@/components/orders/print-document";
import { PrintToolbar } from "@/components/orders/print-toolbar";

export const dynamic = "force-dynamic";

export default async function PrintReceiptPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireProfile();
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const [order, { settings, logoUrl }] = await Promise.all([
    getOrderDetails(id),
    getSettings(),
  ]);

  if (!order) notFound();

  return (
    <div className="min-h-dvh bg-cream-200/70 pb-10 print:bg-white print:pb-0">
      <PrintToolbar
        backHref={`/orders/${order.id}`}
        title={`Order ${order.order_number} · receipt`}
      />
      <div className="px-2 py-5 print:p-0">
        <PrintDocument
          order={order}
          settings={settings}
          logoUrl={logoUrl}
          variant="receipt"
        />
      </div>
    </div>
  );
}
