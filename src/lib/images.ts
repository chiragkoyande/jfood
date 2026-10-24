import "server-only";

import {
  createSignedAssetUrl,
  type StorageBucket,
} from "@/lib/storage";

export function isStoragePath(value: string | null | undefined): boolean {
  if (!value) return false;
  return !value.startsWith("/") && !/^https?:\/\//i.test(value);
}

export function bucketForLogo(): StorageBucket {
  return "brand-assets";
}

export function bucketForProduct(): StorageBucket {
  return "product-images";
}

export async function resolveAssetUrl(
  path: string | null | undefined,
  bucket: StorageBucket = "product-images",
): Promise<string | null> {
  if (!path) return null;
  if (!isStoragePath(path)) return path;
  return createSignedAssetUrl(bucket, path);
}

type ImagePathRow = { image_url: string | null };

/**
 * Signs every distinct stored image path once and returns `path -> URL`.
 * Rows that already hold a public path or absolute URL are passed through.
 */
export async function resolveProductImages(
  rows: ImagePathRow[],
): Promise<Map<string, string>> {
  const paths = Array.from(
    new Set(
      rows
        .map((row) => row.image_url)
        .filter((value): value is string => Boolean(value) && isStoragePath(value)),
    ),
  );

  const pairs = await Promise.all(
    paths.map(async (path) => {
      const url = await createSignedAssetUrl("product-images", path);
      return url ? ([path, url] as const) : null;
    }),
  );

  const mapping = new Map<string, string>();
  for (const pair of pairs) {
    if (pair) mapping.set(pair[0], pair[1]);
  }
  return mapping;
}

export function imageUrlFromMap(
  imageUrl: string | null | undefined,
  mapping: Map<string, string>,
): string | null {
  if (!imageUrl) return null;
  if (!isStoragePath(imageUrl)) return imageUrl;
  return mapping.get(imageUrl) ?? null;
}
