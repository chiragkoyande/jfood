import "server-only";

import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

export type StorageBucket = "product-images" | "brand-assets";

const SIGNED_URL_TTL = 60 * 60;

export function hasStorageEnv(): boolean {
  return Boolean(
    process.env.AWS_ENDPOINT_URL_S3 &&
      process.env.AWS_ACCESS_KEY_ID &&
      process.env.AWS_SECRET_ACCESS_KEY &&
      process.env.AWS_REGION,
  );
}

let client: S3Client | undefined;

export function getS3Client(): S3Client {
  if (client) return client;

  const endpoint = process.env.AWS_ENDPOINT_URL_S3;
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
  const region = process.env.AWS_REGION;

  if (!endpoint || !accessKeyId || !secretAccessKey || !region) {
    throw new Error(
      "Object storage is not configured. Set AWS_ENDPOINT_URL_S3, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY and AWS_REGION.",
    );
  }

  client = new S3Client({
    endpoint,
    region,
    forcePathStyle: true,
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
    credentials: { accessKeyId, secretAccessKey },
  });

  return client;
}

export async function createSignedAssetUrl(
  bucket: StorageBucket,
  path: string,
): Promise<string | null> {
  if (!hasStorageEnv()) return null;

  try {
    return await getSignedUrl(
      getS3Client(),
      new GetObjectCommand({ Bucket: bucket, Key: path }),
      { expiresIn: SIGNED_URL_TTL },
    );
  } catch {
    return null;
  }
}

export async function putStoredObject({
  bucket,
  path,
  body,
  contentType,
}: {
  bucket: StorageBucket;
  path: string;
  body: Uint8Array;
  contentType: string;
}): Promise<void> {
  await getS3Client().send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: path,
      Body: body,
      ContentType: contentType,
      ContentLength: body.byteLength,
      CacheControl: "private, max-age=3600",
    }),
  );
}

export async function deleteStoredObject(
  bucket: StorageBucket,
  path: string,
): Promise<void> {
  if (!hasStorageEnv()) return;

  try {
    await getS3Client().send(
      new DeleteObjectCommand({ Bucket: bucket, Key: path }),
    );
  } catch {
    // Deleting a replaced image is best-effort; the database row is the source
    // of truth and an orphaned object is harmless.
  }
}

export { SIGNED_URL_TTL };
