"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/server";
import { queryOne } from "@/lib/db";
import {
  flattenZodIssues,
  settingsInputSchema,
} from "@/lib/validation";
import { friendlyDbError, logServerError } from "@/lib/errors";
import { deleteStoredImage, uploadImage } from "@/lib/uploads";
import type { ActionState } from "@/types";

type LogoRow = { logo_url: string | null };
type IdRow = { id: number };

export async function saveSettingsAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    await requireAdmin();

    const parsed = settingsInputSchema.safeParse({
      businessName: String(formData.get("businessName") ?? ""),
      tagline: String(formData.get("tagline") ?? ""),
      mobile: String(formData.get("mobile") ?? ""),
      whatsapp: String(formData.get("whatsapp") ?? ""),
      address: String(formData.get("address") ?? ""),
      receiptNote: String(formData.get("receiptNote") ?? ""),
      receiptTerms: String(formData.get("receiptTerms") ?? ""),
      dailyCapacityKg: Number(formData.get("dailyCapacityKg") ?? 0),
    });

    if (!parsed.success) {
      return {
        ok: false,
        error: "Please check the business details.",
        fieldErrors: flattenZodIssues(parsed.error.issues),
      };
    }

    const existing = await queryOne<LogoRow>(
      `select logo_url from public.business_settings where id = 1`,
    );

    if (!existing) {
      return { ok: false, error: "Business settings could not be loaded." };
    }

    const logo = formData.get("logo");
    let logoPath: string | undefined;

    if (logo && typeof logo !== "string" && logo.size > 0) {
      const upload = await uploadImage({
        file: logo,
        bucket: "brand-assets",
        folder: "brand",
        prefix: "logo",
        allowSvg: true,
      });

      if (!upload.ok) {
        return {
          ok: false,
          error: upload.error,
          fieldErrors: { logo: upload.error },
        };
      }
      logoPath = upload.path;
    }

    const removeLogo = formData.get("removeLogo") === "1";
    let logoUrl: string | null | undefined = undefined;
    if (logoPath) logoUrl = logoPath;
    else if (removeLogo) logoUrl = null;

    const values = [
      parsed.data.businessName,
      parsed.data.tagline,
      parsed.data.mobile,
      parsed.data.whatsapp,
      parsed.data.address,
      parsed.data.receiptNote,
      parsed.data.receiptTerms,
      parsed.data.dailyCapacityKg,
    ];

    const updated = await queryOne<IdRow>(
      logoUrl === undefined
        ? `update public.business_settings
           set business_name = $1,
               tagline = $2,
               mobile = $3,
               whatsapp = $4,
               address = $5,
               receipt_note = $6,
               receipt_terms = $7,
               daily_capacity_kg = $8
           where id = 1
           returning id`
        : `update public.business_settings
           set business_name = $1,
               tagline = $2,
               mobile = $3,
               whatsapp = $4,
               address = $5,
               receipt_note = $6,
               receipt_terms = $7,
               daily_capacity_kg = $8,
               logo_url = $9
           where id = 1
           returning id`,
      logoUrl === undefined ? values : [...values, logoUrl],
    );

    if (!updated) {
      if (logoPath) {
        await deleteStoredImage("brand-assets", logoPath);
      }
      return { ok: false, error: "Business settings could not be saved." };
    }

    if (
      existing.logo_url &&
      logoUrl !== undefined &&
      existing.logo_url !== logoUrl
    ) {
      await deleteStoredImage("brand-assets", existing.logo_url);
    }

    revalidatePath("/", "layout");
    return { ok: true, message: "Business settings saved." };
  } catch (error) {
    logServerError("saveSettingsAction", error);
    return {
      ok: false,
      error:
        error instanceof Error && error.message.includes("Admin")
          ? "Only an admin can change business settings."
          : friendlyDbError(
              error,
              "Unable to save business settings. Please try again.",
            ),
    };
  }
}
