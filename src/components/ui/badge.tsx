import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import {
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
} from "@/lib/constants";
import type { OrderStatus, PaymentStatus } from "@/types";

export function Badge({
  children,
  className,
  dot,
}: {
  children: ReactNode;
  className?: string;
  dot?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-[3px] border px-2 py-[0.3rem] text-[0.72rem] font-bold uppercase leading-none tracking-[0.08em]",
        "border-maroon-900/25 bg-transparent text-brown-800",
        className,
      )}
    >
      {dot ? (
        <span className={cn("size-1.5 rounded-full", dot)} aria-hidden="true" />
      ) : null}
      {children}
    </span>
  );
}

export function OrderStatusBadge({
  status,
  className,
}: {
  status: OrderStatus;
  className?: string;
}) {
  const meta = ORDER_STATUS_META[status];
  return (
    <Badge className={cn(meta.className, className)} dot={meta.dot}>
      {meta.label}
    </Badge>
  );
}

export function PaymentBadge({
  status,
  className,
}: {
  status: PaymentStatus;
  className?: string;
}) {
  const meta = PAYMENT_STATUS_META[status];
  return (
    <Badge className={cn(meta.className, className)} dot={meta.dot}>
      {meta.label}
    </Badge>
  );
}

export function RoleBadge({ role }: { role: "admin" | "staff" }) {
  return (
    <Badge
      className={
        role === "admin"
          ? "border-gold-600/50 text-gold-800"
          : "border-maroon-900/25 text-brown-700"
      }
    >
      {role === "admin" ? "Admin" : "Staff"}
    </Badge>
  );
}
