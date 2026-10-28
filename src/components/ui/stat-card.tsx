import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  tone = "default",
  className,
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon?: LucideIcon;
  tone?: "default" | "maroon" | "gold" | "green" | "red" | "orange";
  className?: string;
}) {
  const tones = {
    default: {
      card: "bg-cream-50",
      label: "text-brown-700",
      value: "text-maroon-900",
      sub: "text-brown-700/60",
      rule: "bg-maroon-900/15",
    },
    maroon: {
      card: "bg-maroon-900 border-maroon-900",
      label: "text-gold-200/85",
      value: "text-cream-50",
      sub: "text-cream-200/60",
      rule: "bg-gold-500/60",
    },
    gold: {
      card: "bg-gold-50",
      label: "text-brown-700",
      value: "text-maroon-900",
      sub: "text-brown-700/60",
      rule: "bg-gold-500/70",
    },
    green: {
      card: "bg-cream-50",
      label: "text-brown-700",
      value: "text-leaf-600",
      sub: "text-brown-700/60",
      rule: "bg-leaf-500/50",
    },
    red: {
      card: "bg-cream-50",
      label: "text-brown-700",
      value: "text-red-900",
      sub: "text-brown-700/60",
      rule: "bg-red-700/45",
    },
    orange: {
      card: "bg-cream-50",
      label: "text-brown-700",
      value: "text-orange-900",
      sub: "text-brown-700/60",
      rule: "bg-orange-700/45",
    },
  }[tone];

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[10px] border border-maroon-900/14 px-4 py-3.5",
        tones.card,
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn("absolute inset-x-0 top-0 h-px", tones.rule)}
      />
      <p className={cn("text-[0.8rem] font-semibold leading-snug", tones.label)}>
        {label}
      </p>
      <p
        className={cn(
          "mt-1.5 font-mono text-[1.5rem] font-medium leading-none tracking-[-0.03em] sm:text-[1.65rem]",
          tones.value,
        )}
      >
        {value}
      </p>
      {sub ? (
        <p className={cn("mt-1.5 text-[0.92rem] leading-snug", tones.sub)}>
          {sub}
        </p>
      ) : null}
      {Icon ? (
        <Icon
          className={cn(
            "absolute right-3 top-3 size-3.5 opacity-25",
            tone === "maroon" ? "text-gold-200" : "text-brown-700",
          )}
          strokeWidth={1.8}
          aria-hidden="true"
        />
      ) : null}
    </div>
  );
}
