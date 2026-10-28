"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin, requireProfile } from "@/lib/auth/server";
import { queryOne, queryRows } from "@/lib/db";
import {
  festivalCutoffSchema,
  flattenZodIssues,
  orderRequestSchema,
} from "@/lib/validation";
import { canonicalPhone } from "@/lib/utils";
import { friendlyDbError, logServerError } from "@/lib/errors";
import type { ActionState } from "@/types";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type IdRow = { id: string };
type RequestNumberRow = { request_number: string };

// ---------------------------------------------------------------------------
// Festival cut-offs
// ---------------------------------------------------------------------------

export async function createFestivalCutoffAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    await requireAdmin();
    const parsed = festivalCutoffSchema.safeParse({
      title: String(formData.get("title") ?? ""),
      orderBy: String(formData.get("orderBy") ?? ""),
      deliveryFrom: String(formData.get("deliveryFrom") ?? ""),
      deliveryTo: String(formData.get("deliveryTo") ?? ""),
      note: String(formData.get("note") ?? ""),
    });

    if (!parsed.success) {
      return {
        ok: false,
        error: "Please check the cut-off details.",
        fieldErrors: flattenZodIssues(parsed.error.issues),
      };
    }

    const row = await queryOne<IdRow>(
      `insert into public.festival_cutoffs
         (title, order_by, delivery_from, delivery_to, note)
       values ($1, $2::date, $3::date, $4::date, $5)
       returning id`,
      [
        parsed.data.title,
        parsed.data.orderBy,
        parsed.data.deliveryFrom,
        parsed.data.deliveryTo,
        parsed.data.note,
      ],
    );

    if (!row) {
      return { ok: false, error: "Could not save the cut-off." };
    }

    revalidatePath("/settings");
    revalidatePath("/production");
    revalidatePath("/dashboard");
    revalidatePath("/orders/new");

    return { ok: true, message: "Festival cut-off added." };
  } catch (error) {
    logServerError("createFestivalCutoffAction", error);
    return {
      ok: false,
      error:
        error instanceof Error && error.message.includes("Admin")
          ? "Only an admin can manage cut-offs."
          : friendlyDbError(error, "Could not save the cut-off."),
    };
  }
}

export async function deleteFestivalCutoffAction(
  id: string,
): Promise<ActionState> {
  try {
    await requireAdmin();

    if (!UUID_RE.test(id)) {
      return { ok: false, error: "Invalid cut-off." };
    }

    const row = await queryOne<IdRow>(
      `delete from public.festival_cutoffs where id = $1::uuid returning id`,
      [id],
    );

    if (!row) return { ok: false, error: "Cut-off not found." };

    revalidatePath("/settings");
    revalidatePath("/production");
    revalidatePath("/dashboard");
    revalidatePath("/orders/new");

    return { ok: true, message: "Cut-off removed." };
  } catch (error) {
    logServerError("deleteFestivalCutoffAction", error);
    return {
      ok: false,
      error:
        error instanceof Error && error.message.includes("Admin")
          ? "Only an admin can manage cut-offs."
          : friendlyDbError(error, "Could not remove the cut-off."),
    };
  }
}

// ---------------------------------------------------------------------------
// Public order requests
// ---------------------------------------------------------------------------

export async function submitOrderRequestAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    // Honeypot: real customers never fill this hidden field.
    if (String(formData.get("website") ?? "").trim()) {
      return { ok: true, message: "Request received." };
    }

    let rawItems: unknown = [];
    try {
      rawItems = JSON.parse(String(formData.get("items") ?? "[]"));
    } catch {
      return { ok: false, error: "Choose at least one product." };
    }

    const parsed = orderRequestSchema.safeParse({
      name: String(formData.get("name") ?? ""),
      mobile: String(formData.get("mobile") ?? ""),
      whatsapp: String(formData.get("whatsapp") ?? ""),
      address: String(formData.get("address") ?? ""),
      deliveryDate: String(formData.get("deliveryDate") ?? ""),
      note: String(formData.get("note") ?? ""),
      items: rawItems,
    });

    if (!parsed.success) {
      return {
        ok: false,
        error: "Please check the highlighted details.",
        fieldErrors: flattenZodIssues(parsed.error.issues),
      };
    }

    const data = parsed.data;
    const mobile = canonicalPhone(data.mobile);

    if (new Set(data.items.map((item) => item.productId)).size !== data.items.length) {
      return { ok: false, error: "The same product cannot appear twice." };
    }

    const recent = await queryOne<IdRow>(
      `select id
       from public.order_requests
       where customer_mobile = $1
         and created_at > now() - interval '5 minutes'
       limit 1`,
      [mobile],
    );

    if (recent) {
      return {
        ok: false,
        error:
          "A request from this number was just sent. Please wait a few minutes or call us directly.",
      };
    }

    const products = await queryRows<{
      id: string;
      name: string;
      price_per_kg: number;
      active: boolean;
    }>(
      `select id, name, price_per_kg::float8 as price_per_kg, active
       from public.products
       where id = any($1::uuid[])`,
      [data.items.map((item) => item.productId)],
    );
    const productMap = new Map(products.map((product) => [product.id, product]));

    const lines = data.items.map((item) => {
      const product = productMap.get(item.productId);
      if (!product || !product.active) {
        throw new Error("One of the chosen products is no longer available.");
      }
      return {
        product_id: product.id,
        product_name: product.name,
        quantity_kg: item.quantityKg,
        price_per_kg: Number(product.price_per_kg),
      };
    });

    const row = await queryOne<RequestNumberRow>(
      `insert into public.order_requests
         (customer_name, customer_mobile, customer_whatsapp, customer_address,
          delivery_date, note, items)
       values ($1, $2, $3, $4, $5::date, $6, $7::jsonb)
       returning request_number`,
      [
        data.name,
        mobile,
        data.whatsapp ? canonicalPhone(data.whatsapp) : null,
        data.address,
        data.deliveryDate || null,
        data.note,
        JSON.stringify(lines),
      ],
    );

    if (!row) {
      return { ok: false, error: "Could not send the request. Please try again." };
    }

    revalidatePath("/inbox");

    return {
      ok: true,
      requestNumber: row.request_number,
      message: `Request ${row.request_number} received. We will call you to confirm.`,
    };
  } catch (error) {
    logServerError("submitOrderRequestAction", error);
    return {
      ok: false,
      error:
        error instanceof Error &&
        error.message.includes("no longer available")
          ? "One of the chosen products is no longer available. Please refresh and try again."
          : friendlyDbError(
              error,
              "Could not send the request. Please call or message us instead.",
            ),
    };
  }
}

// ---------------------------------------------------------------------------
// Inbox review
// ---------------------------------------------------------------------------

const REQUEST_STATUSES = ["new", "contacted", "dismissed"] as const;

export async function updateOrderRequestStatusAction(
  requestId: string,
  status: string,
): Promise<ActionState> {
  try {
    await requireProfile();

    if (!UUID_RE.test(requestId)) {
      return { ok: false, error: "Invalid request." };
    }

    if (!REQUEST_STATUSES.includes(status as (typeof REQUEST_STATUSES)[number])) {
      return { ok: false, error: "Choose a valid request status." };
    }

    const row = await queryOne<IdRow>(
      `update public.order_requests
       set status = $2
       where id = $1::uuid
         and status <> 'converted'
       returning id`,
      [requestId, status],
    );

    if (!row) {
      return { ok: false, error: "Request not found or already converted." };
    }

    revalidatePath("/inbox");
    return {
      ok: true,
      message:
        status === "contacted"
          ? "Marked as contacted."
          : status === "dismissed"
            ? "Request dismissed."
            : "Request reopened.",
    };
  } catch (error) {
    logServerError("updateOrderRequestStatusAction", error);
    return {
      ok: false,
      error: friendlyDbError(error, "Could not update the request."),
    };
  }
}

export async function markOrderRequestConvertedAction(
  requestId: string,
  orderId: string,
): Promise<ActionState> {
  try {
    const user = await requireProfile();

    if (!UUID_RE.test(requestId) || !UUID_RE.test(orderId)) {
      return { ok: false, error: "Invalid request." };
    }

    const row = await queryOne<{ request_number: string }>(
      `update public.order_requests
       set status = 'converted', order_id = $2::uuid
       where id = $1::uuid
         and status <> 'converted'
       returning request_number`,
      [requestId, orderId],
    );

    if (!row) {
      return { ok: false, error: "Request not found or already converted." };
    }

    await queryOne<IdRow>(
      `insert into public.order_events
         (order_id, event_type, summary, detail, actor_id)
       values ($1::uuid, 'updated', 'Online request converted', $2, $3::uuid)
       returning id`,
      [orderId, `From ${row.request_number}`, user.id],
    );

    revalidatePath("/inbox");
    return { ok: true, message: "Request converted to an order." };
  } catch (error) {
    logServerError("markOrderRequestConvertedAction", error);
    return {
      ok: false,
      error: friendlyDbError(error, "Could not convert the request."),
    };
  }
}
