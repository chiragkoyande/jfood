"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { updateOrderStatusAction } from "@/lib/actions/orders";
import { ORDER_STATUSES, ORDER_STATUS_META } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { OrderStatus } from "@/types";

export function OrderStatusSelect({
  orderId,
  status,
  className,
  compact = false,
}: {
  orderId: string;
  status: OrderStatus;
  className?: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const [current, setCurrent] = useState<OrderStatus>(status);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    setCurrent(status);
  }, [status]);

  function handleChange(next: OrderStatus) {
    const previous = current;
    setCurrent(next);
    startTransition(async () => {
      const result = await updateOrderStatusAction(orderId, next);
      if (result.ok) {
        toast.success(result.message ?? "Order status updated.");
        router.refresh();
      } else {
        setCurrent(previous);
        toast.error(result.error ?? "Could not update the status.");
      }
    });
  }

  const meta = ORDER_STATUS_META[current];

  return (
    <span className={cn("relative inline-flex items-center", className)}>
      <select
        aria-label={`Order status for ${orderId}`}
        value={current}
        disabled={pending}
        onChange={(event) => handleChange(event.target.value as OrderStatus)}
        className={cn(
          "peer w-full cursor-pointer appearance-none rounded-[3px] border bg-cream-50 font-semibold uppercase tracking-[0.05em] outline-none transition focus-visible:ring-2 focus-visible:ring-gold-500",
          meta.className,
          compact
            ? "min-h-8 py-1 pl-7 pr-7 text-[0.72rem]"
            : "min-h-10 py-2 pl-8 pr-9 text-[0.75rem]",
        )}
      >
        {ORDER_STATUSES.map((value) => (
          <option key={value} value={value}>
            {ORDER_STATUS_META[value].label}
          </option>
        ))}
      </select>
      <span
        className={cn(
          "pointer-events-none absolute size-1.5 rounded-full",
          meta.dot,
          compact ? "left-3" : "left-3.5",
        )}
        aria-hidden="true"
      />
      {pending ? (
        <Loader2
          className="pointer-events-none absolute right-2.5 size-3.5 animate-spin opacity-70"
          aria-hidden="true"
        />
      ) : (
        <svg
          className="pointer-events-none absolute right-2.5 size-3 opacity-60"
          viewBox="0 0 12 12"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="m2.5 4.5 3.5 3 3.5-3"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </span>
  );
}
