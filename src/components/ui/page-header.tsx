import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 border-b border-maroon-900/10 pb-5 sm:flex-row sm:items-end sm:justify-between",
        className,
      )}
    >
      <div className="min-w-0">
        {eyebrow ? (
          <p className="mb-2 flex items-center gap-2.5 text-[0.9rem] font-medium tracking-[0.14em] text-gold-700">
            <span className="inline-block h-px w-6 bg-gold-500" />
            {eyebrow}
          </p>
        ) : null}
        <h1 className="font-display text-[2rem] font-medium leading-[1.04] text-maroon-900 sm:text-[2.65rem]">
          {title}
        </h1>
        {description ? (
          <p className="mt-2 max-w-3xl text-[0.95rem] leading-relaxed text-brown-700/85">
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
          {actions}
        </div>
      ) : null}
    </div>
  );
}
