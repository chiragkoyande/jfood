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
} from "lucide-react";
import { getProducts, getReportData } from "@/lib/data";
import { requireProfile } from "@/lib/auth/server";
import { PageHeader } from "@/components/ui/page-header";
import { buttonClasses } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ProductFormDialog } from "@/components/products/product-form-dialog";
import { ProductActiveToggle } from "@/components/products/product-active-toggle";
import { productNameMr } from "@/lib/constants";
import { formatINR, formatKg } from "@/lib/utils";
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

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Catalogue"
        title="Products & prices"
        description="The Faral range, its Marathi names and today's rates. Saved orders keep the exact name and rate they were recorded with."
        actions={
          <>
            <div className="hidden items-center gap-2 sm:flex">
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
            </div>
            {isAdmin ? <ProductFormDialog /> : null}
          </>
        }
      />

      {!isAdmin ? (
        <div className="flex items-start gap-2.5 border-l-2 border-gold-500 bg-cream-50 px-4 py-3 text-[0.88rem] leading-relaxed text-brown-700">
          <Lock className="mt-0.5 size-3.5 shrink-0 text-gold-700" />
          <p>
            You are signed in as staff. The catalogue is visible here, but only
            an admin can add products, change prices or change availability.
            Ask an admin if something needs updating.
          </p>
        </div>
      ) : null}

      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b border-maroon-900/15 pb-2 text-[0.85rem] text-brown-700/65">
        <span>
          <span className="font-mono font-medium text-brown-900">
            {activeCount}
          </span>{" "}
          active
        </span>
        {inactiveCount > 0 ? (
          <span>
            <span className="font-mono font-medium text-brown-900">
              {inactiveCount}
            </span>{" "}
            inactive
          </span>
        ) : null}
        <span>
          <span className="font-mono font-medium text-brown-900">
            {products.length}
          </span>{" "}
          in catalogue
        </span>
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
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {products.map((product) => {
            const productStats = stats.get(product.id);
            const marathi = productNameMr(product.name);
            return (
              <article
                key={product.id}
                className={`paper-panel group flex flex-col overflow-hidden ${
                  product.active ? "" : "opacity-75"
                }`}
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-cream-200">
                  {product.display_image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={product.display_image_url}
                      alt={product.name}
                      className="size-full object-cover transition duration-500 group-hover:scale-[1.015]"
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <div className="flex size-full flex-col items-center justify-center gap-1.5 text-gold-600/45">
                      <ImagePlus className="size-8" />
                      <span className="text-[0.78rem] font-medium">
                        No photo yet
                      </span>
                    </div>
                  )}
                  {isAdmin ? (
                    <div className="absolute right-2.5 top-2.5">
                      <ProductActiveToggle
                        productId={product.id}
                        productName={product.name}
                        active={product.active}
                      />
                    </div>
                  ) : (
                    <span className="absolute right-2.5 top-2.5 rounded-[3px] border border-cream-50/50 bg-maroon-950/55 px-2 py-1 text-[0.72rem] font-semibold uppercase tracking-[0.08em] text-cream-50">
                      {product.active ? "Active" : "Inactive"}
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-4 sm:p-5">
                  <div className="flex items-baseline justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="font-display text-[1.4rem] font-medium leading-tight text-maroon-900">
                        {product.name}
                      </h2>
                      {marathi ? (
                        <p className="mt-0.5 text-[0.95rem] leading-snug text-brown-700/65">
                          {marathi}
                        </p>
                      ) : null}
                    </div>
                    <p className="shrink-0 text-right">
                      <span className="font-mono text-[1rem] font-medium tabular-nums text-maroon-800">
                        {formatINR(product.price_per_kg)}
                      </span>
                      <span className="block text-[0.78rem] text-brown-700/50">
                        per kg
                      </span>
                    </p>
                  </div>

                  <p className="mt-3 line-clamp-2 min-h-[2.8rem] text-[0.9rem] leading-relaxed text-brown-700/70">
                    {product.description ||
                      "A homemade Faral favourite, prepared fresh for every order."}
                  </p>

                  {productStats &&
                  (productStats.order_count > 0 ||
                    productStats.cancelled_kg > 0) ? (
                    <dl className="mt-4 grid grid-cols-3 border-t border-maroon-900/10 pt-3 text-center">
                      <div className="border-r border-maroon-900/10">
                        <dt className="text-[0.75rem] text-brown-700/55">
                          Orders
                        </dt>
                        <dd className="mt-0.5 font-mono text-[0.85rem] font-medium text-brown-900">
                          {productStats.order_count}
                        </dd>
                      </div>
                      <div className="border-r border-maroon-900/10">
                        <dt className="text-[0.75rem] text-brown-700/55">
                          Sold
                        </dt>
                        <dd className="mt-0.5 font-mono text-[0.85rem] font-medium text-brown-900">
                          {formatKg(productStats.total_kg)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[0.75rem] text-brown-700/55">
                          Sales
                        </dt>
                        <dd className="mt-0.5 font-mono text-[0.85rem] font-medium text-maroon-900">
                          {formatINR(productStats.total_sales)}
                        </dd>
                      </div>
                    </dl>
                  ) : (
                    <p className="mt-4 border-t border-maroon-900/10 pt-3 text-[0.82rem] text-brown-700/50">
                      Not ordered yet.
                    </p>
                  )}

                  <div className="mt-auto flex items-center justify-between gap-2 pt-4">
                    <Link
                      href="/orders/new"
                      className="inline-flex min-h-9 items-center gap-1.5 text-[0.85rem] font-medium text-maroon-700 transition hover:text-maroon-900 hover:underline"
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

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-maroon-900/15 px-1 py-3 text-[0.82rem] leading-relaxed text-brown-700/60">
        <p className="flex items-start gap-2">
          <Package className="mt-0.5 size-3.5 shrink-0 text-gold-700" />
          Order items store their own product name and rate. Changing a price
          here never changes an order that has already been saved.
        </p>
        <Link
          href="/reports"
          className="font-medium text-maroon-700 hover:underline"
        >
          See item-wise sales
        </Link>
      </div>
    </div>
  );
}
