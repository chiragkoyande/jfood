"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/server";
import { queryOne } from "@/lib/db";
import {
  flattenZodIssues,
  productInputSchema,
} from "@/lib/validation";
import { friendlyDbError, logServerError } from "@/lib/errors";
import {
  deleteStoredImage,
  MAX_IMAGE_BYTES,
  uploadImage,
} from "@/lib/uploads";
import type { ActionState } from "@/types";

function revalidateProducts() {
  revalidatePath("/", "layout");
}

function getImageFile(formData: FormData): File | null {
  const value = formData.get("image");
  if (!value || typeof value === "string") return null;
  if (!(value instanceof File) || value.size === 0) return null;
  return value;
}

type IdRow = { id: string };
type ProductImageRow = { id: string; image_url: string | null };

export async function saveProductAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    await requireAdmin();

    const idValue = String(formData.get("id") ?? "").trim();
    const id = idValue || null;
    if (id && !/^[0-9a-f-]{36}$/i.test(id)) {
      return { ok: false, error: "Invalid product." };
    }

    const priceRaw = String(formData.get("pricePerKg") ?? "").trim();
    const parsed = productInputSchema.safeParse({
      name: String(formData.get("name") ?? ""),
      pricePerKg: priceRaw === "" ? Number.NaN : Number(priceRaw),
      description: String(formData.get("description") ?? ""),
      active: formData.get("active") === "on",
    });

    if (!parsed.success) {
      return {
        ok: false,
        error: "Please check the product details.",
        fieldErrors: flattenZodIssues(parsed.error.issues),
      };
    }

    const image = getImageFile(formData);
    if (image && image.size > MAX_IMAGE_BYTES) {
      return {
        ok: false,
        error: "Image must be 5 MB or smaller.",
        fieldErrors: { image: "Image must be 5 MB or smaller." },
      };
    }

    let existing: ProductImageRow | null = null;

    if (id) {
      existing = await queryOne<ProductImageRow>(
        `select id, image_url from public.products where id = $1::uuid`,
        [id],
      );

      if (!existing) {
        return { ok: false, error: "Product not found." };
      }
    }

    let imagePath: string | undefined;
    if (image) {
      const upload = await uploadImage({
        file: image,
        bucket: "product-images",
        folder: "catalogue",
        prefix: "product",
      });
      if (!upload.ok) {
        return {
          ok: false,
          error: upload.error,
          fieldErrors: { image: upload.error },
        };
      }
      imagePath = upload.path;
    }

    const removeImage = formData.get("removeImage") === "1";
    let imageUrl: string | null | undefined = undefined;
    if (imagePath) imageUrl = imagePath;
    else if (removeImage) imageUrl = null;

    const values = [
      parsed.data.name,
      parsed.data.pricePerKg,
      parsed.data.description,
      parsed.data.active,
    ];

    let productId = id;

    if (id) {
      const updated = await queryOne<IdRow>(
        imageUrl === undefined
          ? `update public.products
             set name = $2,
                 price_per_kg = $3::numeric,
                 description = $4,
                 active = $5::boolean
             where id = $1::uuid
             returning id`
          : `update public.products
             set name = $2,
                 price_per_kg = $3::numeric,
                 description = $4,
                 active = $5::boolean,
                 image_url = $6
             where id = $1::uuid
             returning id`,
        imageUrl === undefined ? [id, ...values] : [id, ...values, imageUrl],
      );

      if (!updated) {
        if (imagePath) {
          await deleteStoredImage("product-images", imagePath);
        }
        return { ok: false, error: "Product not found." };
      }

      if (
        existing?.image_url &&
        imageUrl !== undefined &&
        existing.image_url !== imageUrl
      ) {
        await deleteStoredImage("product-images", existing.image_url);
      }
    } else {
      const created = await queryOne<IdRow>(
        `insert into public.products (name, price_per_kg, description, active, image_url)
         values ($1, $2::numeric, $3, $4::boolean, $5)
         returning id`,
        [...values, imagePath ?? null],
      );

      if (!created) {
        if (imagePath) {
          await deleteStoredImage("product-images", imagePath);
        }
        return { ok: false, error: "Unable to create the product." };
      }

      productId = created.id;
    }

    revalidateProducts();
    return {
      ok: true,
      productId: productId ?? undefined,
      message: id ? "Product updated." : "Product added.",
    };
  } catch (error) {
    logServerError("saveProductAction", error);
    return {
      ok: false,
      error: friendlyDbError(error, "Unable to save the product."),
    };
  }
}

export async function toggleProductActiveAction(
  productId: string,
  active: boolean,
): Promise<ActionState> {
  try {
    await requireAdmin();
    if (!/^[0-9a-f-]{36}$/i.test(productId)) {
      return { ok: false, error: "Invalid product." };
    }

    const updated = await queryOne<IdRow>(
      `update public.products
       set active = $2::boolean
       where id = $1::uuid
       returning id`,
      [productId, active],
    );

    if (!updated) {
      return { ok: false, error: "Product not found." };
    }

    revalidateProducts();
    return {
      ok: true,
      message: active ? "Product activated." : "Product deactivated.",
    };
  } catch (error) {
    logServerError("toggleProductActiveAction", error);
    return {
      ok: false,
      error: friendlyDbError(error, "Unable to update the product."),
    };
  }
}
