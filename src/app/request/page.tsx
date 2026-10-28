import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, MapPin, Phone } from "lucide-react";
import { getFestivalCutoffs, getProducts, getSettings } from "@/lib/data";
import { formatDate, todayISO } from "@/lib/dates";
import { BrandMark } from "@/components/ui/brand";
import { RequestForm } from "@/components/requests/request-form";

export const metadata: Metadata = {
  title: "Order Faral",
  description:
    "Send a Faral order request to Jagruti Foods. The kitchen calls to confirm every order.",
};

export const dynamic = "force-dynamic";

export default async function RequestPage() {
  const [{ settings, logoUrl }, products, cutoffs] = await Promise.all([
    getSettings(),
    getProducts(),
    getFestivalCutoffs(true),
  ]);

  const today = todayISO();
  const openCutoffs = cutoffs.filter((cutoff) => cutoff.delivery_to >= today);

  const productOptions = products
    .filter((product) => product.active)
    .map((product) => ({
      id: product.id,
      name: product.name,
      pricePerKg: Number(product.price_per_kg),
      imageUrl: product.display_image_url,
      description: product.description,
    }));

  return (
    <div className="app-background min-h-dvh">
      <main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
        <header className="paper-panel overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-maroon-900/12 px-4 py-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <BrandMark logoUrl={logoUrl} size={48} priority />
              <div className="min-w-0">
                <p className="truncate font-display text-[1.15rem] font-medium leading-tight text-maroon-900">
                  {settings.business_name}
                </p>
                <p className="truncate text-[0.85rem] text-gold-700">
                  {settings.tagline}
                </p>
              </div>
            </div>
            <div className="text-right text-[0.85rem] leading-relaxed text-brown-700/65">
              <a
                href={`tel:${settings.mobile.replace(/[^\d+]/g, "")}`}
                className="inline-flex items-center gap-1.5 font-medium text-maroon-800 hover:underline"
              >
                <Phone className="size-3.5" /> {settings.mobile}
              </a>
              <p className="mt-0.5 flex items-start justify-end gap-1.5 text-[0.8rem]">
                <MapPin className="mt-0.5 size-3 shrink-0" />
                <span className="max-w-[15rem] text-right">
                  {settings.address}
                </span>
              </p>
            </div>
          </div>

          <div className="px-4 py-6 sm:px-6 sm:py-8">
            <p className="font-mono text-[0.82rem] font-medium uppercase tracking-[0.12em] text-gold-700">
              Festival order request
            </p>
            <h1 className="mt-2 font-display text-[2rem] font-medium leading-[1.1] tracking-[-0.01em] text-maroon-900 sm:text-[2.6rem]">
              Faral from our kitchen,
              <br className="hidden sm:block" /> booked in a minute.
            </h1>
            <p className="mt-3 max-w-xl text-[0.98rem] leading-relaxed text-brown-700/75">
              Tell us what you would like and when you need it. The kitchen
              will call you to confirm the items, the delivery date and the
              payment — nothing is charged here.
            </p>
          </div>
        </header>

        {openCutoffs.length > 0 ? (
          <div className="mt-4 space-y-2">
            {openCutoffs.slice(0, 3).map((cutoff) => {
              const closed = cutoff.order_by < today;
              return (
                <div
                  key={cutoff.id}
                  className={`flex items-start gap-2.5 border-l-2 px-4 py-3 text-[0.9rem] leading-relaxed ${
                    closed
                      ? "border-stone-400 bg-stone-100/70 text-stone-700"
                      : "border-gold-500 bg-gold-50/70 text-brown-800"
                  }`}
                >
                  <CalendarDays className="mt-0.5 size-4 shrink-0 text-gold-700" />
                  <div>
                    <p className="font-medium">
                      {cutoff.title} · deliveries {formatDate(cutoff.delivery_from)}{" "}
                      to {formatDate(cutoff.delivery_to)}
                    </p>
                    <p className="mt-0.5 text-[0.85rem]">
                      {closed
                        ? "The online window has closed for these dates. Send a request anyway and we will call if there is room."
                        : `Please send your request by ${formatDate(cutoff.order_by)}.`}
                      {cutoff.note ? ` ${cutoff.note}` : ""}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        ) : null}

        <div className="mt-5">
          <RequestForm
            products={productOptions}
            mobile={settings.mobile}
            whatsapp={settings.whatsapp}
          />
        </div>

        <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-maroon-900/12 pt-4 text-[0.82rem] text-brown-700/50">
          <p>
            {settings.business_name} · {settings.address}
          </p>
          <Link href="/login" className="hover:text-maroon-800 hover:underline">
            Staff sign in
          </Link>
        </footer>
      </main>
    </div>
  );
}
