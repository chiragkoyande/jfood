/**
 * Environment helpers for Neon Auth.
 *
 * Deliberately free of `server-only` and SDK imports so the edge middleware
 * can read the same configuration without pulling in `next/headers`.
 */

export type AuthEnv = {
  baseUrl: string;
  secret: string;
};

export function authEnv(): AuthEnv | null {
  const baseUrl = process.env.NEON_AUTH_BASE_URL?.trim();
  const secret = process.env.NEON_AUTH_COOKIE_SECRET?.trim();
  if (!baseUrl || !secret) return null;
  return { baseUrl, secret };
}

export function hasAuthEnv(): boolean {
  const env = authEnv();
  return Boolean(env && env.secret.length >= 32);
}

export function requireAuthEnv(): AuthEnv {
  const env = authEnv();

  if (!env) {
    throw new Error(
      "Authentication is not configured. Set NEON_AUTH_BASE_URL and NEON_AUTH_COOKIE_SECRET.",
    );
  }

  if (env.secret.length < 32) {
    throw new Error(
      "NEON_AUTH_COOKIE_SECRET must be at least 32 characters long.",
    );
  }

  return env;
}
