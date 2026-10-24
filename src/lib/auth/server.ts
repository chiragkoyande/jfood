import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { getAuth } from "@/lib/auth/config";
import { hasAuthEnv } from "@/lib/auth/env";
import { hasDatabaseEnv, queryOne } from "@/lib/db";
import { logServerError } from "@/lib/errors";
import type { Profile, SessionUser } from "@/types";
import type { ProfileRow } from "@/types/database";

export type AuthContext = {
  userId: string;
  email: string;
  profile: Profile | null;
};

async function loadProfile(userId: string): Promise<Profile | null> {
  if (!hasDatabaseEnv()) return null;

  return queryOne<ProfileRow>(
    `select id, user_id, full_name, role, created_at, updated_at
     from public.profiles
     where user_id = $1::uuid`,
    [userId],
  );
}

/**
 * Resolves the Neon Auth session once per request and joins it to the staff
 * allowlist. A Neon Auth account without a profile is authenticated but has no
 * workspace access, so it receives `profile: null`.
 */
export const getAuthContext = cache(async (): Promise<AuthContext | null> => {
  if (!hasAuthEnv()) return null;

  try {
    const { data, error } = await getAuth().getSession();

    if (error || !data?.user) return null;

    const profile = await loadProfile(data.user.id);

    return {
      userId: data.user.id,
      email: data.user.email ?? "",
      profile,
    };
  } catch (error) {
    logServerError("getAuthContext", error);
    return null;
  }
});

export async function requireUser(): Promise<AuthContext> {
  const context = await getAuthContext();
  if (!context) redirect("/login");
  return context;
}

export async function requireProfile(): Promise<SessionUser> {
  const context = await requireUser();

  if (!context.profile) {
    redirect("/login?error=profile");
  }

  return {
    id: context.userId,
    email: context.email,
    profile: context.profile,
  };
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireProfile();

  if (user.profile.role !== "admin") {
    throw new Error("Admin access is required.");
  }

  return user;
}

export function isAdmin(user: SessionUser | AuthContext | null): boolean {
  if (!user) return false;
  return user.profile?.role === "admin";
}
