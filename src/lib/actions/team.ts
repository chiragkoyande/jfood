"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/server";
import { getAuth } from "@/lib/auth/config";
import { hasAuthEnv } from "@/lib/auth/env";
import { queryOne } from "@/lib/db";
import {
  flattenZodIssues,
  teamMemberSchema,
} from "@/lib/validation";
import { friendlyDbError, logServerError } from "@/lib/errors";
import type { ActionState, AppRole } from "@/types";
import type { ProfileRow } from "@/types/database";

type CountRow = { count: number };
type UserRow = { id: string; email: string; name?: string; role?: string };

function authRoleFor(role: AppRole): "admin" | "user" {
  return role === "admin" ? "admin" : "user";
}

function isExistingAccountError(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    lower.includes("already") ||
    lower.includes("exists") ||
    lower.includes("registered") ||
    lower.includes("duplicate")
  );
}

export async function createTeamMemberAction(
  _previous: ActionState,
  formData: FormData,
): Promise<ActionState> {
  try {
    await requireAdmin();

    if (!hasAuthEnv()) {
      return {
        ok: false,
        error:
          "Team management needs NEON_AUTH_BASE_URL and NEON_AUTH_COOKIE_SECRET in the server environment.",
      };
    }

    const parsed = teamMemberSchema.safeParse({
      fullName: String(formData.get("fullName") ?? ""),
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
      role: String(formData.get("role") ?? "staff"),
    });

    if (!parsed.success) {
      return {
        ok: false,
        error: "Please check the new team member details.",
        fieldErrors: flattenZodIssues(parsed.error.issues),
      };
    }

    const email = parsed.data.email.toLowerCase();
    const authRole = authRoleFor(parsed.data.role);
    const auth = getAuth();

    const created = await auth.admin.createUser({
      email,
      password: parsed.data.password,
      name: parsed.data.fullName,
      role: authRole,
    });

    if (!created.error && created.data?.user) {
      const user = created.data.user;

      const profile = await queryOne<ProfileRow>(
        `insert into public.profiles (user_id, full_name, role)
         values ($1::uuid, $2, $3::public.app_role)
         on conflict (user_id) do update
           set full_name = excluded.full_name,
               role = excluded.role
         returning id, user_id, full_name, role,
                   created_at::text as created_at,
                   updated_at::text as updated_at`,
        [user.id, parsed.data.fullName, parsed.data.role],
      );

      if (!profile) {
        await auth.admin.removeUser({ userId: user.id }).catch(() => undefined);
        return {
          ok: false,
          error:
            "The account was created but the staff profile could not be assigned. The account has been removed.",
        };
      }

      revalidatePath("/", "layout");
      return {
        ok: true,
        message: `${parsed.data.fullName} can now sign in as ${parsed.data.role}.`,
      };
    }

    const message = created.error?.message ?? "Unable to create the account.";

    if (!isExistingAccountError(message)) {
      logServerError("createTeamMemberAction/createUser", created.error);
      return { ok: false, error: "Unable to create the staff account." };
    }

    // The email already has a Neon Auth account (for example a self-signup).
    // Allowlisting it is the whole point of the profile table, so attach a
    // profile and synchronise the Better Auth role instead of failing.
    const listed = await auth.admin.listUsers({
      query: {
        searchValue: email,
        searchField: "email",
        searchOperator: "starts_with",
        limit: 20,
      },
    });

    if (listed.error) {
      logServerError("createTeamMemberAction/listUsers", listed.error);
      return { ok: false, error: "Unable to look up the existing account." };
    }

    const users = (listed.data?.users ?? []) as UserRow[];
    const existing = users.find(
      (candidate) => candidate.email?.toLowerCase() === email,
    );

    if (!existing) {
      return {
        ok: false,
        error:
          "An account with this email already exists but could not be matched. Check Neon Auth and try again.",
        fieldErrors: { email: "This email is already registered." },
      };
    }

    const setRole = await auth.admin.setRole({
      userId: existing.id,
      role: authRole,
    });

    if (setRole.error) {
      logServerError("createTeamMemberAction/setRole", setRole.error);
      return {
        ok: false,
        error: "Unable to synchronise the account role. Please try again.",
      };
    }

    const profile = await queryOne<ProfileRow>(
      `insert into public.profiles (user_id, full_name, role)
       values ($1::uuid, $2, $3::public.app_role)
       on conflict (user_id) do update
         set full_name = excluded.full_name,
             role = excluded.role
       returning id, user_id, full_name, role,
                 created_at::text as created_at,
                 updated_at::text as updated_at`,
      [existing.id, parsed.data.fullName, parsed.data.role],
    );

    if (!profile) {
      await auth.admin
        .setRole({
          userId: existing.id,
          role: authRoleFor((existing.role as AppRole) ?? "staff"),
        })
        .catch(() => undefined);

      return {
        ok: false,
        error: "Unable to assign the staff profile. Please try again.",
      };
    }

    revalidatePath("/", "layout");
    return {
      ok: true,
      message: `Existing account ${email} added as ${parsed.data.role}.`,
    };
  } catch (error) {
    logServerError("createTeamMemberAction", error);
    return {
      ok: false,
      error:
        error instanceof Error && error.message.includes("Admin")
          ? "Only an admin can add team members."
          : friendlyDbError(error, "Unable to create the staff account."),
    };
  }
}

export async function updateMemberRoleAction(
  profileId: string,
  role: "admin" | "staff",
): Promise<ActionState> {
  try {
    const currentUser = await requireAdmin();

    if (!/^[0-9a-f-]{36}$/i.test(profileId)) {
      return { ok: false, error: "Invalid team member." };
    }

    const target = await queryOne<ProfileRow>(
      `select id, user_id, full_name, role,
              created_at::text as created_at,
              updated_at::text as updated_at
       from public.profiles
       where id = $1::uuid`,
      [profileId],
    );

    if (!target) {
      return { ok: false, error: "Team member not found." };
    }

    if (target.user_id === currentUser.id && role !== "admin") {
      return {
        ok: false,
        error: "You cannot remove your own admin access.",
      };
    }

    if (target.role === "admin" && role === "staff") {
      const admins = await queryOne<CountRow>(
        `select count(*)::int as count from public.profiles where role = 'admin'`,
      );

      if ((admins?.count ?? 0) <= 1) {
        return { ok: false, error: "At least one admin must remain." };
      }
    }

    if (target.role === role) {
      return { ok: true, message: `${target.full_name} is already ${role}.` };
    }

    const auth = getAuth();
    const nextAuthRole = authRoleFor(role);
    const previousAuthRole = authRoleFor(target.role);

    const setRole = await auth.admin.setRole({
      userId: target.user_id,
      role: nextAuthRole,
    });

    if (setRole.error) {
      logServerError("updateMemberRoleAction/setRole", setRole.error);
      return {
        ok: false,
        error: "Unable to synchronise the account role. Please try again.",
      };
    }

    const updated = await queryOne<ProfileRow>(
      `update public.profiles
       set role = $2::public.app_role
       where id = $1::uuid
       returning id, user_id, full_name, role,
                 created_at::text as created_at,
                 updated_at::text as updated_at`,
      [profileId, role],
    );

    if (!updated) {
      await auth.admin
        .setRole({ userId: target.user_id, role: previousAuthRole })
        .catch(() => undefined);

      return { ok: false, error: "Unable to update the team member." };
    }

    revalidatePath("/", "layout");
    return {
      ok: true,
      message: `${target.full_name} is now ${role}.`,
    };
  } catch (error) {
    logServerError("updateMemberRoleAction", error);
    return {
      ok: false,
      error: friendlyDbError(error, "Unable to update the team member."),
    };
  }
}
