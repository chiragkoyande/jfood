import "server-only";

import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

export function hasDatabaseEnv(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

let client: NeonQueryFunction<false, false> | undefined;

/**
 * Neon's HTTP driver. Every query is parameterised; no user input is ever
 * interpolated into SQL text. The client is created lazily so the app can
 * still boot (and show a setup message) when environment variables are absent.
 */
export function getSql(): NeonQueryFunction<false, false> {
  if (client) return client;

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "Database is not configured. Set DATABASE_URL to the Neon pooled connection string.",
    );
  }

  client = neon(connectionString);
  return client;
}

export async function queryRows<T>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  const sql = getSql();
  return (await sql.query(text, params)) as T[];
}

export async function queryOne<T>(
  text: string,
  params: unknown[] = [],
): Promise<T | null> {
  const rows = await queryRows<T>(text, params);
  return rows[0] ?? null;
}
