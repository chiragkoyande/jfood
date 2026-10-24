"use server";

import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth/server";
import { queryOne } from "@/lib/db";
import { orderInputSchema } from "@/lib/validation";
import { flattenZodIssues } from "@/lib/validation";
import { paymentUpdateSchema, statusUpdateSchema } from "@/lib/validation";
import { canonicalPhone } from "@/lib/utils";
import { friendlyDbError, logServerError } from "@/lib/errors";
import type { ActionState } from "@/types";

function revalidateAll() {
  revalidatePath("/", "layout");
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type IdRow = { id: string };
type SavedOrderRow = { order_id: string };
type OrderNumberRow = { order_number: string };
type PaymentRow = {
  subtotal: number;
  total: number;
  discount: number;
};

export async function saveOrderAction(
  orderId: string | null,
  input: unknown,
): Promise<ActionState> {
  try {
    const user = await requireProfile();
    const parsed = orderInputSchema.safeParse(input);

    if (!parsed.success) {
      return {
        ok: false,
        error: "Please check the highlighted fields.",
        fieldErrors: flattenZodIssues(parsed.error.issues),
      };
    }

    if (orderId && !UUID_RE.test(orderId)) {
      return { ok: false, error: "Invalid order." };
    }

    const data = parsed.data;

    const saved = await queryOne<SavedOrderRow>(
      `select public.save_order(
         $1::uuid,
         $2::uuid,
         $3::uuid,
         $4::jsonb,
         $5::jsonb,
         $6::jsonb
       ) as order_id`,
      [
        user.id,
        orderId,
        data.customerId ?? null,
        // The HTTP driver serialises a plain JS array as a Postgres array, not
        // as JSON, so JSON payloads must be stringified before binding.
        JSON.stringify({
          name: data.customer.name,
          mobile: canonicalPhone(data.customer.mobile),
          whatsapp: data.customer.whatsapp
            ? canonicalPhone(data.customer.whatsapp)
            : null,
          address: data.customer.address,
          notes: data.customer.notes,
        }),
        JSON.stringify({
          order_date: data.order.orderDate,
          delivery_date: data.order.deliveryDate,
          status: data.order.status,
          discount: data.order.discount,
          paid_amount: data.order.paidAmount,
          prepared_by: data.order.preparedBy,
          notes: data.order.notes,
        }),
        JSON.stringify(
          data.items.map((item) => ({
            product_id: item.productId,
            quantity_kg: item.quantityKg,
          })),
        ),
      ],
    );

    if (!saved?.order_id) {
      return { ok: false, error: "Unable to save the order. Please try again." };
    }

    const order = await queryOne<OrderNumberRow>(
      `select order_number from public.orders where id = $1::uuid`,
      [saved.order_id],
    );

    revalidateAll();

    return {
      ok: true,
      orderId: saved.order_id,
      message: orderId
        ? `Order ${order?.order_number ?? ""} updated.`.trim()
        : `Order ${order?.order_number ?? ""} created.`.trim(),
    };
  } catch (error) {
    logServerError("saveOrderAction", error);
    return {
      ok: false,
      error: friendlyDbError(
        error as { message?: string; code?: string },
        "Unable to save the order. Please try again.",
      ),
    };
  }
}

export async function updateOrderStatusAction(
  orderId: string,
  status: string,
): Promise<ActionState> {
  try {
    await requireProfile();
    const parsed = statusUpdateSchema.safeParse({ orderId, status });

    if (!parsed.success) {
      return { ok: false, error: "Choose a valid order status." };
    }

    const updated = await queryOne<IdRow>(
      `update public.orders
       set status = $1::public.order_status
       where id = $2::uuid
       returning id`,
      [parsed.data.status, parsed.data.orderId],
    );

    if (!updated) {
      return { ok: false, error: "Order not found." };
    }

    revalidateAll();
    return { ok: true, message: "Order status updated." };
  } catch (error) {
    logServerError("updateOrderStatusAction", error);
    return {
      ok: false,
      error: friendlyDbError(error, "Unable to update the order status."),
    };
  }
}

export async function updateOrderPaymentAction(
  input: unknown,
): Promise<ActionState> {
  try {
    await requireProfile();
    const parsed = paymentUpdateSchema.safeParse(input);

    if (!parsed.success) {
      return {
        ok: false,
        error: "Enter a valid discount and paid amount.",
        fieldErrors: flattenZodIssues(parsed.error.issues),
      };
    }

    const order = await queryOne<PaymentRow>(
      `select
         subtotal::float8 as subtotal,
         total::float8 as total,
         discount::float8 as discount
       from public.orders
       where id = $1::uuid`,
      [parsed.data.orderId],
    );

    if (!order) {
      return { ok: false, error: "Order not found." };
    }

    if (parsed.data.discount > order.subtotal) {
      return { ok: false, error: "Discount cannot be more than the subtotal." };
    }

    const totalAfterDiscount = order.subtotal - parsed.data.discount;
    if (parsed.data.paidAmount > totalAfterDiscount) {
      return {
        ok: false,
        error: "Paid amount cannot be more than the order total.",
      };
    }

    const updated = await queryOne<IdRow>(
      `update public.orders
       set discount = $2::numeric,
           paid_amount = $3::numeric
       where id = $1::uuid
       returning id`,
      [parsed.data.orderId, parsed.data.discount, parsed.data.paidAmount],
    );

    if (!updated) {
      return { ok: false, error: "Order not found." };
    }

    revalidateAll();
    return { ok: true, message: "Payment details updated." };
  } catch (error) {
    logServerError("updateOrderPaymentAction", error);
    return {
      ok: false,
      error: friendlyDbError(error, "Unable to update the payment details."),
    };
  }
}

export async function deleteOrderAction(orderId: string): Promise<ActionState> {
  try {
    await requireProfile();

    if (!UUID_RE.test(orderId)) {
      return { ok: false, error: "Invalid order." };
    }

    const deleted = await queryOne<IdRow>(
      `delete from public.orders where id = $1::uuid returning id`,
      [orderId],
    );

    if (!deleted) {
      return { ok: false, error: "Order not found." };
    }

    revalidateAll();
    return { ok: true, message: "Order deleted." };
  } catch (error) {
    logServerError("deleteOrderAction", error);
    return {
      ok: false,
      error: friendlyDbError(error, "Unable to delete the order."),
    };
  }
}
