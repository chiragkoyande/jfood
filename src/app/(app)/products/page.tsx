import type { Metadata } from "next";
import Link from "next/link";
import {
  BarChart3,
  Cookie,
  ImagePlus,
  Lock,
  Package,
  Plus,
  ShoppingBasket,
  Sparkles,
} from "lucide-react";
import { getProducts, getReportData } from "@/lib/data";
import { requireProfile } from "@/lib/auth/server";
import { PageHeader } from "@/components/ui/page-header";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { ProductFormDialog } from "@/components/products/product-form-dialog";
import { ProductActiveToggle } from "@/components/products/product-active-toggle";
import { formatINR, formatKg, formatPricePerKg } from "@/lib/utils";
import type { ProductReportRow } from "@/types";

export const metadata: Metadata = {
  title: "Products",
};

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  const user = await requireProfile();
  const isAdmin = user.profile.role === "admin";

  const [products, report] = await Promise.all([
    getProducts({ includeInactive: true }),
    getReportData({ key: "all", from: null, to: null, label: "All time" }),
  ]);

  const stats = new Map<string, ProductReportRow>(
    report.report.map((row) => [row.product_id, row]),
  );
  const activeCount = products.filter((product) => product.active).length;
  const inactiveCount = products.length - activeCount;
  const catalogueValue = products.reduce(
    (sum, product) => sum + Number(product.price_per_kg),
    0,
  );

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Catalogue"
        title="Products & prices"
        description="Manage the Faral range. Saved orders keep the exact product name and rate they were recorded with, so price changes only apply to new orders."
        actions={
          <>
            <Link
              href="/reports"
              className={buttonClasses({ variant: "outline", size: "md" })}
            >
              <BarChart3 className="size-4" /> Reports
            </Link>
            <Link
              href="/orders/new"
              className={buttonClasses({ variant: "secondary", size: "md" })}
            >
              <Plus className="size-4" /> New order
            </Link>
            {isAdmin ? <ProductFormDialog /> : null}
          </>
        }
      />

      {!isAdmin ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-gold-500/25 bg-gold-50/60 px-4 py-3 text-xs leading-relaxed text-brown-700">
          <Lock className="mt-0.5 size-3.5 shrink-0 text-gold-700" />
          <p>
            You are signed in as staff. The catalogue is visible here, but only
            an admin can add products, change prices or change availability.
            Ask an admin if something needs updating.
          </p>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2 text-[0.68rem]">
        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-800">
          {activeCount} active
        </span>
        {inactiveCount > 0 ? (
          <span className="rounded-full border border-stone-200 bg-stone-100 px-2.5 py-1 font-semibold text-stone-600">
            {inactiveCount} inactive
          </span>
        ) : null}
        <span className="rounded-full border border-cream-300 bg-white/60 px-2.5 py-1 font-medium text-brown-700/60">
          {products.length} in catalogue
        </span>
        {products.length > 0 ? (
          <span className="rounded-full border border-gold-500/25 bg-gold-50/60 px-2.5 py-1 font-medium text-brown-700/60">
            Sum of rates {formatINR(catalogueValue)}
          </span>
        ) : null}
      </div>

      {products.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Cookie className="size-6" />}
            title="No products yet"
            description="Add Chakli, Besan Laddu, Shankarpali, Anarse, Karanji and Poha Chivda with their rates per kilogram to start taking orders."
            action={
              isAdmin ? (
                <ProductFormDialog
                  label="Add first product"
                  size="sm"
                  variant="primary"
                />
              ) : null
            }
          />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {products.map((product) => {
            const productStats = stats.get(product.id);
            return (
              <article
                key={product.id}
                className={`group relative flex flex-col overflow-hidden rounded-2xl border bg-white/85 shadow-[var(--shadow-card)] transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-warm)] ${
                  product.active
                    ? "border-gold-500/20"
                    : "border-stone-200 opacity-80"
                }`}
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-cream-100">
                  {product.display_image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={product.display_image_url}
                      alt={product.name}
                      className="size-full object-cover transition duration-300 group-hover:scale-[1.02]"
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <div className="flex size-full flex-col items-center justify-center gap-1.5 text-gold-600/45">
                      <ImagePlus className="size-7" />
                      <span className="text-[0.62rem] font-semibold uppercase tracking-wider">
                        No photo
                      </span>
                    </div>
                  )}
                  <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-2.5">
                    <Badge className="border-white/60 bg-white/90 text-brown-700 shadow-sm">
                      {formatPricePerKg(product.price_per_kg)}
                    </Badge>
                    {isAdmin ? (
                      <ProductActiveToggle
                        productId={product.id}
                        productName={product.name}
                        active={product.active}
                      />
                    ) : (
                      <Badge
                        className={
                          product.active
                            ? "border-emerald-200 bg-emerald-50/95 text-emerald-700"
                            : "border-stone-200 bg-stone-100/95 text-stone-600"
                        }
                      >
                        {product.active ? "Active" : "Inactive"}
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="font-display text-lg font-semibold leading-tight text-maroon-900">
                      {product.name}
                    </h2>
                    <span className="shrink-0 font-display text-lg font-semibold tabular-nums text-maroon-800">
                      {formatINR(product.price_per_kg)}
                      <span className="ml-0.5 text-[0.62rem] font-sans font-medium text-brown-700/45">
                        /kg
                      </span>
                    </span>
                  </div>

                  <p className="mt-1.5 line-clamp-2 min-h-[2.4rem] text-[0.74rem] leading-relaxed text-brown-700/65">
                    {product.description ||
                      "A homemade Faral favourite, prepared fresh for every order."}
                  </p>

                  {productStats &&
                  (productStats.order_count > 0 ||
                    productStats.cancelled_kg > 0) ? (
                    <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-lg border border-cream-200 bg-cream-50/75 px-2.5 py-2 text-center">
                      <div>
                        <p className="text-[0.55rem] font-bold uppercase tracking-wider text-brown-700/40">
                          Orders
                        </p>
                        <p className="mt-0.5 text-[0.74rem] font-semibold tabular-nums text-brown-900">
                          {productStats.order_count}
                        </p>
                      </div>
                      <div>
                        <p className="text-[0.55rem] font-bold uppercase tracking-wider text-brown-700/40">
                          Sold
                        </p>
                        <p className="mt-0.5 text-[0.74rem] font-semibold tabular-nums text-brown-900">
                          {formatKg(productStats.total_kg)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[0.55rem] font-bold uppercase tracking-wider text-brown-700/40">
                          Sales
                        </p>
                        <p className="mt-0.5 text-[0.74rem] font-semibold tabular-nums text-maroon-900">
                          {formatINR(productStats.total_sales)}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-3 flex items-center gap-1.5 rounded-lg border border-dashed border-cream-300 bg-cream-50/60 px-2.5 py-2 text-[0.64rem] text-brown-700/45">
                      <Sparkles className="size-3 text-gold-600/60" />
                      Not ordered yet — add it to a new order.
                    </p>
                  )}

                  <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                    <Link
                      href="/orders/new"
                      className="inline-flex min-h-8 items-center gap-1.5 rounded-lg px-1.5 text-[0.68rem] font-semibold text-maroon-700 transition hover:bg-cream-100"
                    >
                      <ShoppingBasket className="size-3.5" /> Use in an order
                    </Link>
                    {isAdmin ? (
                      <ProductFormDialog
                        product={{
                          id: product.id,
                          name: product.name,
                          pricePerKg: Number(product.price_per_kg),
                          description: product.description,
                          active: product.active,
                          imageUrl: product.display_image_url,
                        }}
                        label="Edit"
                        variant="outline"
                        size="sm"
                      />
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gold-500/20 bg-white/60 px-4 py-3.5 text-[0.68rem] leading-relaxed text-brown-700/55">
        <p className="flex items-start gap-2">
          <Package className="mt-0.5 size-3.5 shrink-0 text-gold-700" />
          Order items store their own product name and rate. Changing a price
          here never changes an order that has already been saved.
        </p>
        <Link
          href="/reports"
          className="font-semibold text-maroon-700 hover:underline"
        >
          See item-wise sales
        </Link>
      </div>
    </div>
  );
}
