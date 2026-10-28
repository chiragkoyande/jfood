"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Select } from "@/components/ui/field";
import { updateMemberRoleAction } from "@/lib/actions/team";

export function TeamMemberRoleSelect({
  profileId,
  name,
  role,
  isSelf,
}: {
  profileId: string;
  name: string;
  role: "admin" | "staff";
  isSelf: boolean;
}) {
  const router = useRouter();
  const [value, setValue] = useState(role);
  const [pending, startTransition] = useTransition();

  function change(next: "admin" | "staff") {
    if (next === value) return;
    const previous = value;
    setValue(next);

    startTransition(async () => {
      const result = await updateMemberRoleAction(profileId, next);
      if (!result.ok) {
        setValue(previous);
        toast.error(result.error ?? "Could not update the role.");
        return;
      }
      toast.success(result.message ?? `${name} is now ${next}.`);
      router.refresh();
    });
  }

  if (isSelf) {
    return (
      <span className="inline-flex items-center gap-1.5 text-[0.88rem] font-medium text-brown-700/50">
        {pending ? <Loader2 className="size-3 animate-spin" /> : null}
        Your account
      </span>
    );
  }

  return (
    <div className="relative">
      <Select
        value={value}
        onChange={(event) =>
          change(event.target.value === "admin" ? "admin" : "staff")
        }
        disabled={pending}
        aria-label={`Role for ${name}`}
        className="min-h-9 min-w-[7.5rem] py-1 text-xs"
      >
        <option value="staff">Staff</option>
        <option value="admin">Admin</option>
      </Select>
      {pending ? (
        <Loader2 className="pointer-events-none absolute right-8 top-1/2 size-3 -translate-y-1/2 animate-spin text-gold-600" />
      ) : null}
    </div>
  );
}
