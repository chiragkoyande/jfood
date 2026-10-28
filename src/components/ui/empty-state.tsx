import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center px-5 py-12 text-center sm:py-16",
        className,
      )}
    >
      {icon ? (
        <div className="mb-3 text-gold-600">
          {icon}
        </div>
      ) : null}
      <h3 className="font-display text-xl font-medium text-maroon-900">
        {title}
      </h3>
      {description ? (
        <p className="mt-1.5 max-w-sm text-[0.92rem] leading-relaxed text-brown-700/70">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
