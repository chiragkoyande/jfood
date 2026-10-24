"use client";

import { useActionState, useState } from "react";
import { AlertCircle, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { signInAction } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/field";

export function LoginForm({
  next,
  initialError,
  configured,
}: {
  next: string;
  initialError?: string;
  configured: boolean;
}) {
  const [state, formAction, pending] = useActionState(signInAction, {
    error: initialError,
  });
  const [showPassword, setShowPassword] = useState(false);
  const error = state.error;

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="next" value={next} />

      {!configured ? (
        <FormError>
          Neon Auth is not configured yet. Add NEON_AUTH_BASE_URL and
          NEON_AUTH_COOKIE_SECRET to your environment, then restart the app.
        </FormError>
      ) : null}

      {error ? (
        <FormError>
          <span className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span>{error}</span>
          </span>
        </FormError>
      ) : null}

      <div>
        <label
          htmlFor="email"
          className="mb-1.5 block text-[0.7rem] font-bold uppercase tracking-[0.09em] text-brown-700"
        >
          Email address
        </label>
        <div className="relative">
          <Mail
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-brown-700/40"
            aria-hidden="true"
          />
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            autoCapitalize="none"
            required
            disabled={!configured}
            placeholder="you@jagrutifoods.in"
            className="input-base pl-10"
            aria-invalid={Boolean(error) || undefined}
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="password"
          className="mb-1.5 block text-[0.7rem] font-bold uppercase tracking-[0.09em] text-brown-700"
        >
          Password
        </label>
        <div className="relative">
          <LockKeyhole
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-brown-700/40"
            aria-hidden="true"
          />
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            disabled={!configured}
            placeholder="Enter your password"
            className="input-base pl-10 pr-12"
            aria-invalid={Boolean(error) || undefined}
          />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            className="absolute right-1 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-brown-700/50 transition hover:bg-cream-200 hover:text-maroon-800"
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
          >
            {showPassword ? (
              <EyeOff className="size-4" />
            ) : (
              <Eye className="size-4" />
            )}
          </button>
        </div>
      </div>

      <Button
        type="submit"
        size="lg"
        loading={pending}
        disabled={!configured}
        className="mt-2 w-full"
      >
        Sign in to workspace
      </Button>

      <p className="text-center text-[0.66rem] leading-relaxed text-brown-700/45">
        Forgot your password? Ask the owner to reset it in Neon Auth → Users.
      </p>
    </form>
  );
}
