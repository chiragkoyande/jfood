"use server";

import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth/server";
import { queryOne } from "@/lib/db";
import { ORDER_STATUS_META } from "@/lib/constants";
import { formatDate } from "@/lib/dates";
import { orderInputSchema } from "@/lib/validation";
import { flattenZodIssues } from "@/lib/validation";
import { paymentUpdateSchema, statusUpdateSchema } from "@/lib/validation";
import { canonicalPhone, formatINR } from "@/lib/utils";
import { friendlyDbError, logServerError } from "@/lib/errors";
import type { ActionState, OrderStatus } from "@/types";

function revalidateAll() {
  revalidatePath("/", "layout");
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type IdRow = { id: string };
type SavedOrderRow = { order_id: string };
type PaymentRow = {
  subtotal: number;
  total: number;
  discount: number;
  paid_amount: number;
};
type OrderEventSnapshot = {
  order_number: string;
  status: OrderStatus;
  paid_amount: number;
  discount: number;
  delivery_date: string;
  order_date: string;
  prepared_by: string | null;
  notes: string | null;
  total: number;
  remaining_amount: number;
};

type OrderEventType = "created" | "status" | "payment" | "delivery" | "updated";

async function logOrderEvent(
  orderId: string,
  eventType: OrderEventType,
  summary: string,
  detail: string | null,
  actorId: string,
) {
  try {
    await queryOne<IdRow>(
      `insert into public.order_events
         (order_id, event_type, summary, detail, actor_id)
       values ($1::uuid, $2, $3, $4, $5::uuid)
       returning id`,
      [orderId, eventType, summary, detail, actorId],
    );
  } catch (error) {
    // The order is already saved. Timeline history must never turn a
    // successful save into a failed one.
    logServerError("logOrderEvent", error);
  }
}

const ORDER_EVENT_COLUMNS = `
  order_number,
  status,
  paid_amount::float8 as paid_amount,
  discount::float8 as discount,
  to_char(delivery_date, 'YYYY-MM-DD') as delivery_date,
  to_char(order_date, 'YYYY-MM-DD') as order_date,
  prepared_by,
  notes,
  total::float8 as total,
  remaining_amount::float8 as remaining_amount
`;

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

    const before = orderId
      ? await queryOne<OrderEventSnapshot>(
          `select ${ORDER_EVENT_COLUMNS}
           from public.orders
           where id = $1::uuid`,
          [orderId],
        )
      : null;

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

    const order = await queryOne<OrderEventSnapshot>(
      `select ${ORDER_EVENT_COLUMNS}
       from public.orders
       where id = $1::uuid`,
      [saved.order_id],
    );

    if (!order) {
      return { ok: false, error: "Unable to save the order. Please try again." };
    }

    if (!before) {
      await logOrderEvent(
        saved.order_id,
        "created",
        "Order booked",
        `Delivery ${formatDate(order.delivery_date)} · ${formatINR(order.total)}`,
        user.id,
      );
    } else {
      const events: {
        type: OrderEventType;
        summary: string;
        detail: string | null;
      }[] = [];

      if (before.status !== order.status) {
        events.push({
          type: "status",
          summary: "Status changed",
          detail: `${ORDER_STATUS_META[before.status].label} → ${
            ORDER_STATUS_META[order.status].label
          }`,
        });
      }

      if (
        Number(before.paid_amount) !== Number(order.paid_amount) ||
        Number(before.discount) !== Number(order.discount)
      ) {
        events.push({
          type: "payment",
          summary: "Payment updated",
          detail: `${formatINR(order.paid_amount)} received · ${formatINR(
            order.remaining_amount,
          )} balance`,
        });
      }

      if (before.delivery_date !== order.delivery_date) {
        events.push({
          type: "delivery",
          summary: "Delivery date changed",
          detail: `${formatDate(before.delivery_date)} → ${formatDate(
            order.delivery_date,
          )}`,
        });
      }

      if (events.length === 0) {
        events.push({
          type: "updated",
          summary: "Order details updated",
          detail: null,
        });
      }

      for (const event of events) {
        await logOrderEvent(
          saved.order_id,
          event.type,
          event.summary,
          event.detail,
          user.id,
        );
      }
    }

    revalidateAll();

    return {
      ok: true,
      orderId: saved.order_id,
      message: orderId
        ? `Order ${order.order_number} updated.`
        : `Order ${order.order_number} created.`,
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
    const user = await requireProfile();
    const parsed = statusUpdateSchema.safeParse({ orderId, status });

    if (!parsed.success) {
      return { ok: false, error: "Choose a valid order status." };
    }

    const existing = await queryOne<{ status: OrderStatus }>(
      `select status from public.orders where id = $1::uuid`,
      [parsed.data.orderId],
    );

    if (!existing) {
      return { ok: false, error: "Order not found." };
    }

    if (existing.status === parsed.data.status) {
      return { ok: true, message: "Order status is already up to date." };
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

    await logOrderEvent(
      parsed.data.orderId,
      "status",
      "Status changed",
      `${ORDER_STATUS_META[existing.status].label} → ${
        ORDER_STATUS_META[parsed.data.status].label
      }`,
      user.id,
    );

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
    const user = await requireProfile();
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
         discount::float8 as discount,
         paid_amount::float8 as paid_amount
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

    const updated = await queryOne<{
      id: string;
      paid_amount: number;
      discount: number;
      remaining_amount: number;
    }>(
      `update public.orders
       set discount = $2::numeric,
           paid_amount = $3::numeric
       where id = $1::uuid
       returning
         id,
         paid_amount::float8 as paid_amount,
         discount::float8 as discount,
         remaining_amount::float8 as remaining_amount`,
      [parsed.data.orderId, parsed.data.discount, parsed.data.paidAmount],
    );

    if (!updated) {
      return { ok: false, error: "Order not found." };
    }

    if (
      Number(updated.paid_amount) !== Number(order.paid_amount) ||
      Number(updated.discount) !== Number(order.discount)
    ) {
      await logOrderEvent(
        parsed.data.orderId,
        "payment",
        "Payment updated",
        `${formatINR(updated.paid_amount)} received · ${formatINR(
          updated.remaining_amount,
        )} balance`,
        user.id,
      );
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
