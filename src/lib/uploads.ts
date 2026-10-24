import "server-only";

import { isStoragePath } from "@/lib/images";
import {
  deleteStoredObject,
  hasStorageEnv,
  putStoredObject,
  type StorageBucket,
} from "@/lib/storage";

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/svg+xml": "svg",
};

export type UploadResult =
  | { ok: true; path: string }
  | { ok: false; error: string };

export async function uploadImage({
  file,
  bucket,
  folder,
  prefix,
  allowSvg = false,
}: {
  file: File;
  bucket: StorageBucket;
  folder?: string;
  prefix: string;
  allowSvg?: boolean;
}): Promise<UploadResult> {
  if (!hasStorageEnv()) {
    return {
      ok: false,
      error:
        "Object storage is not configured. Set the AWS_ENDPOINT_URL_S3 and storage credential variables.",
    };
  }

  const extension = EXTENSIONS[file.type];

  if (!extension || (!allowSvg && extension === "svg")) {
    return {
      ok: false,
      error: "Use a JPG, PNG, WEBP or GIF image.",
    };
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return { ok: false, error: "Image must be 5 MB or smaller." };
  }

  const safeFolder = folder ? `${folder.replace(/^\/+|\/+$/g, "")}/` : "";
  const path = `${safeFolder}${prefix}-${crypto.randomUUID()}.${extension}`;

  try {
    const body = new Uint8Array(await file.arrayBuffer());
    await putStoredObject({
      bucket,
      path,
      body,
      contentType: file.type,
    });
  } catch {
    return { ok: false, error: "Unable to upload the image. Please try again." };
  }

  return { ok: true, path };
}

export async function deleteStoredImage(
  bucket: StorageBucket,
  path: string | null | undefined,
) {
  if (!path || !isStoragePath(path)) return;
  await deleteStoredObject(bucket, path);
}
