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
        "inline-flex min-h-7 items-center gap-1.5 rounded-[3px] border px-2 py-1 text-[0.72rem] font-bold uppercase tracking-[0.07em] transition",
        optimisticActive
          ? "border-cream-50/60 bg-cream-50/95 text-maroon-900 hover:bg-cream-50"
          : "border-cream-50/40 bg-maroon-950/40 text-cream-100 hover:bg-maroon-950/60",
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
