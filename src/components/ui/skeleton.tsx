import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-lg bg-gradient-to-r from-cream-200/80 via-cream-100 to-cream-200/80",
        className,
      )}
      aria-hidden="true"
    />
  );
}
