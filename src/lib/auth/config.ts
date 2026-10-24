import "server-only";

import { createNeonAuth } from "@neondatabase/auth/next/server";
import { requireAuthEnv } from "@/lib/auth/env";

type NeonAuth = ReturnType<typeof createNeonAuth>;

let instance: NeonAuth | undefined;

/**
 * The auth server is created lazily so a missing environment variable cannot
 * break `next build` or prevent the setup screens from rendering.
 */
export function getAuth(): NeonAuth {
  if (instance) return instance;

  const { baseUrl, secret } = requireAuthEnv();

  instance = createNeonAuth({
    baseUrl,
    cookies: {
      secret,
      sessionDataTtl: 300,
    },
  });

  return instance;
}
