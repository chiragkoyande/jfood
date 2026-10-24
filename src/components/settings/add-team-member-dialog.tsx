"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Eye,
  EyeOff,
  KeyRound,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { createTeamMemberAction } from "@/lib/actions/team";

export function AddTeamMemberDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"admin" | "staff">("staff");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

  function reset() {
    setFullName("");
    setEmail("");
    setPassword("");
    setRole("staff");
    setShowPassword(false);
    setError(null);
    setFieldErrors({});
  }

  function handleSave() {
    setError(null);
    setFieldErrors({});

    const formData = new FormData();
    formData.set("fullName", fullName.trim());
    formData.set("email", email.trim());
    formData.set("password", password);
    formData.set("role", role);

    startTransition(async () => {
      const result = await createTeamMemberAction({ ok: false }, formData);
      if (!result.ok) {
        setError(result.error ?? "Could not create the account.");
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }

      toast.success(result.message ?? "Team member added.");
      reset();
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <>
      <Button
        type="button"
        size="md"
        icon={<UserPlus className="size-4" />}
        onClick={() => setOpen(true)}
      >
        Add team member
      </Button>

      <Modal
        open={open}
        onClose={() => {
          if (!pending) {
            setOpen(false);
            reset();
          }
        }}
        title="Add a team member"
        description="Create a private sign-in for someone who helps with orders. No email is sent — share the password with them directly."
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setOpen(false);
                reset();
              }}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              loading={pending}
              onClick={handleSave}
              icon={<UserPlus className="size-4" />}
            >
              Create account
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {error ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm font-medium text-red-800"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              {error}
            </div>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              label="Full name"
              htmlFor="team-name"
              required
              error={fieldErrors.fullName}
              className="sm:col-span-2"
            >
              <Input
                id="team-name"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                placeholder="e.g. Priya Patil"
                autoComplete="name"
                maxLength={120}
                disabled={pending}
              />
            </Field>

            <Field
              label="Email address"
              htmlFor="team-email"
              required
              error={fieldErrors.email}
              className="sm:col-span-2"
            >
              <Input
                id="team-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@example.com"
                autoComplete="email"
                disabled={pending}
              />
            </Field>

            <Field
              label="Temporary password"
              htmlFor="team-password"
              required
              error={fieldErrors.password}
              hint="At least 8 characters. They can keep using it to sign in."
              className="sm:col-span-2"
            >
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-brown-700/40" />
                <Input
                  id="team-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Set a sign-in password"
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={72}
                  className="pl-9 pr-11"
                  disabled={pending}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  className="absolute right-1.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-brown-700/50 transition hover:bg-cream-100 hover:text-maroon-800"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  disabled={pending}
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
            </Field>

            <Field
              label="Role"
              htmlFor="team-role"
              error={fieldErrors.role}
              hint="Staff can take orders and view reports. Admins can also manage products, settings and team access."
              className="sm:col-span-2"
            >
              <Select
                id="team-role"
                value={role}
                onChange={(event) =>
                  setRole(event.target.value === "admin" ? "admin" : "staff")
                }
                disabled={pending}
              >
                <option value="staff">Staff</option>
                <option value="admin">Admin</option>
              </Select>
            </Field>
          </div>

          <p className="rounded-lg border border-gold-500/25 bg-gold-50/60 px-3 py-2 text-[0.68rem] leading-relaxed text-brown-700/65">
            Team accounts are separate from customers. They sign in at the same
            login page and only see this private workspace.
          </p>
        </div>
      </Modal>
    </>
  );
}
