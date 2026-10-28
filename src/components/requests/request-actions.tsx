"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, CircleSlash, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { updateOrderRequestStatusAction } from "@/lib/actions/operations";
import { Button } from "@/components/ui/button";
import type { OrderRequest } from "@/types";

export function RequestActions({
  requestId,
  status,
}: {
  requestId: string;
  status: OrderRequest["status"];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function update(next: "new" | "contacted" | "dismissed") {
    startTransition(async () => {
      const result = await updateOrderRequestStatusAction(requestId, next);
      if (result.ok) {
        toast.success(result.message ?? "Request updated.");
        router.refresh();
      } else {
        toast.error(result.error ?? "Could not update the request.");
      }
    });
  }

  if (status === "converted") {
    return (
      <span className="text-[0.85rem] font-medium text-leaf-600">
        Converted to an order
      </span>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {status !== "contacted" ? (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          loading={pending}
          onClick={() => update("contacted")}
        >
          <Check className="size-3.5" /> Mark contacted
        </Button>
      ) : (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          loading={pending}
          onClick={() => update("new")}
        >
          <RotateCcw className="size-3.5" /> Back to new
        </Button>
      )}
      {status !== "dismissed" ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          loading={pending}
          onClick={() => update("dismissed")}
        >
          <CircleSlash className="size-3.5" /> Dismiss
        </Button>
      ) : (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          loading={pending}
          onClick={() => update("new")}
        >
          <RotateCcw className="size-3.5" /> Reopen
        </Button>
      )}
    </div>
  );
}
