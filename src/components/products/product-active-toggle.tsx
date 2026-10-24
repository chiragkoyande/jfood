"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Power } from "lucide-react";
import { toast } from "sonner";
import { toggleProductActiveAction } from "@/lib/actions/products";
import { cn } from "@/lib/utils";

export function ProductActiveToggle({
  productId,
  productName,
  active,
}: {
  productId: string;
  productName: string;
  active: boolean;
}) {
  const router = useRouter();
  const [optimisticActive, setOptimisticActive] = useState(active);
  const [pending, startTransition] = useTransition();

  function toggle() {
    const next = !optimisticActive;
    setOptimisticActive(next);

    startTransition(async () => {
      const result = await toggleProductActiveAction(productId, next);
      if (!result.ok) {
        setOptimisticActive(!next);
        toast.error(result.error ?? "Could not update the product.");
        return;
      }
      toast.success(
        result.message ??
          `${productName} ${next ? "is now available" : "is now hidden"}.`,
      );
      router.refresh();
    });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-pressed={optimisticActive}
      aria-label={`${optimisticActive ? "Deactivate" : "Activate"} ${productName}`}
      title={
        optimisticActive
          ? "Available for new orders — click to hide"
          : "Hidden from new orders — click to make available"
      }
      className={cn(
        "inline-flex min-h-8 items-center gap-1.5 rounded-full border px-2.5 text-[0.64rem] font-bold transition",
        optimisticActive
          ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
          : "border-stone-300 bg-stone-100 text-stone-600 hover:bg-stone-200",
      )}
    >
      {pending ? (
        <Loader2 className="size-3 animate-spin" />
      ) : (
        <Power className="size-3" />
      )}
      {optimisticActive ? "Active" : "Inactive"}
    </button>
  );
}
