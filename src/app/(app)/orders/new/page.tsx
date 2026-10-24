import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ClipboardList } from "lucide-react";
import { getCustomer, getProducts, isUuid } from "@/lib/data";
import { requireProfile } from "@/lib/auth/server";
import { PageHeader } from "@/components/ui/page-header";
import { buttonClasses } from "@/components/ui/button";
import {
  OrderForm,
  type OrderProductOption,
} from "@/components/orders/order-form";

export const metadata: Metadata = {
  title: "New order",
};

export const dynamic = "force-dynamic";

export default async function NewOrderPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const customerParam = Array.isArray(params.customer)
    ? params.customer[0]
    : params.customer;

  const user = await requireProfile();
  const [products, initialCustomer] = await Promise.all([
    getProducts({ includeInactive: true }),
    customerParam && isUuid(customerParam)
      ? getCustomer(customerParam)
      : Promise.resolve(null),
  ]);

  const productOptions: OrderProductOption[] = products.map((product) => ({
    id: product.id,
    name: product.name,
    pricePerKg: Number(product.price_per_kg),
    imageUrl: product.display_image_url,
    description: product.description,
    active: product.active,
  }));

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Quick order"
        title="Create a new order"
        description="A fast, single screen for taking a Faral order — client, items, delivery and payment."
        actions={
          <>
            <Link
              href="/orders"
              className={buttonClasses({ variant: "outline" })}
            >
              <ClipboardList className="size-4" /> All orders
            </Link>
            <Link
              href="/dashboard"
              className={buttonClasses({ variant: "ghost" })}
            >
              <ArrowLeft className="size-4" /> Dashboard
            </Link>
          </>
        }
      />

      {initialCustomer ? (
        <p className="rounded-xl border border-gold-500/25 bg-gold-50/60 px-4 py-2.5 text-xs text-brown-700">
          Starting an order for{" "}
          <span className="font-semibold text-maroon-900">
            {initialCustomer.name}
          </span>{" "}
          ({initialCustomer.mobile}). Change the client below if needed.
        </p>
      ) : null}

      <OrderForm
        products={productOptions}
        defaultPreparedBy={user.profile.full_name}
        initialCustomer={
          initialCustomer
            ? {
                id: initialCustomer.id,
                values: {
                  name: initialCustomer.name,
                  mobile: initialCustomer.mobile,
                  whatsapp: initialCustomer.whatsapp ?? "",
                  address: initialCustomer.address ?? "",
                  notes: initialCustomer.notes ?? "",
                },
              }
            : null
        }
      />
    </div>
  );
}
