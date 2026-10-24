"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getAuth } from "@/lib/auth/config";
import { hasAuthEnv } from "@/lib/auth/env";
import { hasDatabaseEnv, queryOne } from "@/lib/db";
import { logServerError } from "@/lib/errors";

export type LoginState = {
  error?: string;
};

type ProfileIdRow = { id: string };

function safeNextPath(value: FormDataEntryValue | null): string {
  if (typeof value !== "string") return "/dashboard";
  if (!value.startsWith("/") || value.startsWith("//")) return "/dashboard";
  if (value.startsWith("/login")) return "/dashboard";
  return value;
}

export async function signInAction(
  _previous: LoginState,
  formData: FormData,
): Promise<LoginState> {
  if (!hasAuthEnv()) {
    return {
      error:
        "Authentication is not configured. Add NEON_AUTH_BASE_URL and NEON_AUTH_COOKIE_SECRET (32+ characters) to the environment.",
    };
  }

  if (!hasDatabaseEnv()) {
    return {
      error:
        "The database is not configured. Add DATABASE_URL to the environment.",
    };
  }

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = safeNextPath(formData.get("next"));

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "Enter a valid email address." };
  }

  if (!password) {
    return { error: "Enter your password." };
  }

  try {
    const { data, error } = await getAuth().signIn.email({ email, password });

    if (error || !data?.user) {
      const message = (error?.message ?? "").toLowerCase();

      if (message.includes("invalid") || message.includes("credential")) {
        return {
          error: "That email and password combination is not recognised.",
        };
      }
      if (message.includes("verified") || message.includes("confirm")) {
        return {
          error:
            "This account has not been verified yet. Ask the owner to verify it in Neon Auth.",
        };
      }
      if (
        error?.status === 429 ||
        message.includes("too many") ||
        message.includes("rate")
      ) {
        return {
          error: "Too many attempts. Please wait a minute and try again.",
        };
      }

      logServerError("signInAction", error);
      return { error: "Unable to sign in right now. Please try again." };
    }

    const profile = await queryOne<ProfileIdRow>(
      `select id from public.profiles where user_id = $1::uuid`,
      [data.user.id],
    );

    if (!profile) {
      await getAuth()
        .signOut()
        .catch(() => undefined);

      return {
        error:
          "This account is not on the staff allowlist. Ask the business owner to add your email under Settings → Team access.",
      };
    }
  } catch (error) {
    logServerError("signInAction", error);
    return { error: "Unable to sign in right now. Please try again." };
  }

  revalidatePath("/", "layout");
  redirect(next);
}

export async function signOutAction(): Promise<void> {
  try {
    if (hasAuthEnv()) {
      await getAuth().signOut();
    }
  } catch (error) {
    logServerError("signOutAction", error);
  }

  revalidatePath("/", "layout");
  redirect("/login");
}
