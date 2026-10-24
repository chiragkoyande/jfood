"use server";

import { revalidatePath } from "next/cache";
import { requireProfile } from "@/lib/auth/server";
import { queryOne } from "@/lib/db";
import {
  customerInputSchema,
  flattenZodIssues,
} from "@/lib/validation";
import { canonicalPhone } from "@/lib/utils";
import { friendlyDbError, logServerError } from "@/lib/errors";
import type { ActionState } from "@/types";

function revalidateCustomers() {
  revalidatePath("/", "layout");
}

type IdRow = { id: string };

export async function saveCustomerAction(
  customerId: string | null,
  input: unknown,
): Promise<ActionState> {
  try {
    await requireProfile();
    const parsed = customerInputSchema.safeParse(input);

    if (!parsed.success) {
      return {
        ok: false,
        error: "Please check the highlighted fields.",
        fieldErrors: flattenZodIssues(parsed.error.issues),
      };
    }

    if (customerId && !/^[0-9a-f-]{36}$/i.test(customerId)) {
      return { ok: false, error: "Invalid customer." };
    }

    const data = parsed.data;
    const params = [
      data.name,
      canonicalPhone(data.mobile),
      data.whatsapp ? canonicalPhone(data.whatsapp) : null,
      data.address,
      data.notes,
    ];

    if (customerId) {
      const updated = await queryOne<IdRow>(
        `update public.customers
         set name = $2,
             mobile = $3,
             whatsapp = $4,
             address = $5,
             notes = $6
         where id = $1::uuid
         returning id`,
        [customerId, ...params],
      );

      if (!updated) {
        return { ok: false, error: "Customer not found." };
      }

      revalidateCustomers();
      return {
        ok: true,
        customerId,
        message: "Customer details updated.",
      };
    }

    const created = await queryOne<IdRow>(
      `insert into public.customers (name, mobile, whatsapp, address, notes)
       values ($1, $2, $3, $4, $5)
       returning id`,
      params,
    );

    if (!created) {
      return { ok: false, error: "Unable to create the customer." };
    }

    revalidateCustomers();
    return {
      ok: true,
      customerId: created.id,
      message: "Customer added.",
    };
  } catch (error) {
    logServerError("saveCustomerAction", error);
    return {
      ok: false,
      error: friendlyDbError(error, "Unable to save the customer. Please try again."),
    };
  }
}
