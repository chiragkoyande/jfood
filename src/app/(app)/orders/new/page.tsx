import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ClipboardList, Inbox } from "lucide-react";
import {
  getCustomer,
  getOrderDetails,
  getOrderRequest,
  getProducts,
  isUuid,
  searchCustomers,
} from "@/lib/data";
import { requireProfile } from "@/lib/auth/server";
import { formatDate } from "@/lib/dates";
import { PageHeader } from "@/components/ui/page-header";
import { buttonClasses } from "@/components/ui/button";
import {
  OrderForm,
  type OrderProductOption,
} from "@/components/orders/order-form";
import { canonicalPhone } from "@/lib/utils";

export const metadata: Metadata = {
  title: "New order",
};

export const dynamic = "force-dynamic";

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function NewOrderPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const customerParam = firstParam(params.customer);
  const repeatParam = firstParam(params.repeat);
  const requestParam = firstParam(params.request);

  const user = await requireProfile();

  const request =
    requestParam && isUuid(requestParam)
      ? await getOrderRequest(requestParam)
      : null;

  if (request?.status === "converted" && request.order_id) {
    redirect(`/orders/${request.order_id}`);
  }

  const [products, directCustomer, repeatOrder] = await Promise.all([
    getProducts({ includeInactive: true }),
    customerParam && isUuid(customerParam)
      ? getCustomer(customerParam)
      : Promise.resolve(null),
    repeatParam && isUuid(repeatParam)
      ? getOrderDetails(repeatParam)
      : Promise.resolve(null),
  ]);

  const requestCustomer = request
    ? ((await searchCustomers(request.customer_mobile, 20)).find(
        (candidate) =>
          canonicalPhone(candidate.mobile) ===
          canonicalPhone(request.customer_mobile),
      ) ?? null)
    : null;

  const productOptions: OrderProductOption[] = products.map((product) => ({
    id: product.id,
    name: product.name,
    pricePerKg: Number(product.price_per_kg),
    imageUrl: product.display_image_url,
    description: product.description,
    active: product.active,
  }));

  // The page supports three ways in: a plain customer prefill, repeating a
  // past order, and converting an online request. They never save by
  // themselves — staff review the seeded form and press Save.
  const seededFromOrder = repeatOrder
    ? {
        id: repeatOrder.customer.id,
        values: {
          name: repeatOrder.customer.name,
          mobile: repeatOrder.customer.mobile,
          whatsapp: repeatOrder.customer.whatsapp ?? "",
          address: repeatOrder.customer.address ?? "",
          notes: repeatOrder.customer.notes ?? "",
        },
      }
    : null;

  const seededFromRequest = request
    ? {
        id: requestCustomer?.id ?? null,
        values: {
          name: request.customer_name,
          mobile: request.customer_mobile,
          whatsapp: request.customer_whatsapp ?? "",
          address: request.customer_address ?? "",
          notes: requestCustomer?.notes ?? "",
        },
      }
    : null;

  const initialCustomer = seededFromOrder
    ? seededFromOrder
    : seededFromRequest
      ? seededFromRequest
      : directCustomer
        ? {
            id: directCustomer.id,
            values: {
              name: directCustomer.name,
              mobile: directCustomer.mobile,
              whatsapp: directCustomer.whatsapp ?? "",
              address: directCustomer.address ?? "",
              notes: directCustomer.notes ?? "",
            },
          }
        : null;

  const seedItems = request
    ? request.items.map((item) => ({
        productId: item.product_id,
        quantityKg: item.quantity_kg,
      }))
    : repeatOrder
      ? repeatOrder.items.map((item) => ({
          productId: item.product_id,
          quantityKg: Number(item.quantity_kg),
        }))
      : undefined;

  const seedNotice = request
    ? {
        label: "Online request",
        detail: `${request.request_number} from ${request.customer_name}, received ${formatDate(
          request.created_at.slice(0, 10),
        )}. Check the items, set the delivery date and confirm the order.`,
        href: "/inbox",
      }
    : repeatOrder
      ? {
          label: "Repeat order",
          detail: `Items copied from ${repeatOrder.order_number} (${formatDate(
            repeatOrder.delivery_date,
          )}). Quantities use today's catalogue prices.`,
          href: `/orders/${repeatOrder.id}`,
        }
      : null;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Quick order"
        title="Create a new order"
        description="A fast, single screen for taking a Faral order — client, items, delivery and payment."
        actions={
          <>
            {request ? (
              <Link href="/inbox" className={buttonClasses({ variant: "outline" })}>
                <Inbox className="size-4" /> Back to inbox
              </Link>
            ) : (
              <Link
                href="/orders"
                className={buttonClasses({ variant: "outline" })}
              >
                <ClipboardList className="size-4" /> All orders
              </Link>
            )}
            <Link
              href="/dashboard"
              className={buttonClasses({ variant: "ghost" })}
            >
              <ArrowLeft className="size-4" /> Dashboard
            </Link>
          </>
        }
      />

      {initialCustomer && !request && !repeatOrder ? (
        <p className="rounded-lg border border-gold-500/25 bg-gold-50/60 px-4 py-2.5 text-xs text-brown-700">
          Starting an order for{" "}
          <span className="font-semibold text-maroon-900">
            {initialCustomer.values.name}
          </span>{" "}
          ({initialCustomer.values.mobile}). Change the client below if needed.
        </p>
      ) : null}

      <OrderForm
        products={productOptions}
        defaultPreparedBy={user.profile.full_name}
        initialCustomer={initialCustomer}
        seedItems={seedItems}
        seedNotice={seedNotice}
        seedNotes={request?.note ?? undefined}
        seedDeliveryDate={request?.delivery_date ?? undefined}
        requestId={request?.id ?? null}
      />
    </div>
  );
}
