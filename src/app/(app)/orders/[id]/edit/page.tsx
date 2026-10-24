import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Printer } from "lucide-react";
import { getOrderDetails, getProducts, isUuid } from "@/lib/data";
import { requireProfile } from "@/lib/auth/server";
import { PageHeader } from "@/components/ui/page-header";
import { buttonClasses } from "@/components/ui/button";
import {
  OrderForm,
  type OrderFormInitial,
  type OrderProductOption,
} from "@/components/orders/order-form";

export const metadata: Metadata = {
  title: "Edit order",
};

export const dynamic = "force-dynamic";

export default async function EditOrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const user = await requireProfile();
  const [order, products] = await Promise.all([
    getOrderDetails(id),
    getProducts({ includeInactive: true }),
  ]);

  if (!order) notFound();

  const productOptions: OrderProductOption[] = products.map((product) => ({
    id: product.id,
    name: product.name,
    pricePerKg: Number(product.price_per_kg),
    imageUrl: product.display_image_url,
    description: product.description,
    active: product.active,
  }));

  const initial: OrderFormInitial = {
    id: order.id,
    orderNumber: order.order_number,
    customerId: order.customer_id,
    customer: {
      name: order.customer.name,
      mobile: order.customer.mobile,
      whatsapp: order.customer.whatsapp ?? "",
      address: order.customer.address ?? "",
      notes: order.customer.notes ?? "",
    },
    orderDate: order.order_date,
    deliveryDate: order.delivery_date,
    status: order.status,
    discount: Number(order.discount),
    paidAmount: Number(order.paid_amount),
    preparedBy: order.prepared_by ?? "",
    notes: order.notes ?? "",
    items: order.items.map((item) => ({
      productId: item.product_id,
      productName: item.product_name,
      quantityKg: Number(item.quantity_kg),
      pricePerKg: Number(item.price_per_kg),
    })),
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={`Order ${order.order_number}`}
        title="Edit order"
        description="Update client details, quantities, delivery information and payment. Existing item rates remain locked."
        actions={
          <>
            <Link
              href={`/orders/${order.id}`}
              className={buttonClasses({ variant: "outline" })}
            >
              <ArrowLeft className="size-4" /> Back to order
            </Link>
            <Link
              href={`/orders/${order.id}/print`}
              target="_blank"
              className={buttonClasses({ variant: "ghost" })}
            >
              <Printer className="size-4" /> Print order
            </Link>
          </>
        }
      />

      <OrderForm
        products={productOptions}
        initial={initial}
        defaultPreparedBy={user.profile.full_name}
      />
    </div>
  );
}
