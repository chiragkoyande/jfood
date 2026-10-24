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
      card: "bg-white/80",
      icon: "bg-cream-200 text-brown-700",
      value: "text-maroon-900",
    },
    maroon: {
      card: "bg-maroon-900 text-cream-50 border-maroon-800",
      icon: "bg-white/10 text-gold-300 border border-white/10",
      value: "text-gold-100",
    },
    gold: {
      card: "bg-gradient-to-br from-gold-100/90 to-cream-50 border-gold-400/40",
      icon: "bg-gold-500/15 text-gold-700 border border-gold-500/20",
      value: "text-maroon-900",
    },
    green: {
      card: "bg-emerald-50/80 border-emerald-200/70",
      icon: "bg-emerald-100 text-emerald-700",
      value: "text-emerald-900",
    },
    red: {
      card: "bg-red-50/70 border-red-200/70",
      icon: "bg-red-100 text-red-700",
      value: "text-red-900",
    },
    orange: {
      card: "bg-orange-50/80 border-orange-200/70",
      icon: "bg-orange-100 text-orange-700",
      value: "text-orange-900",
    },
  }[tone];

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border p-4 shadow-[var(--shadow-card)] transition-transform duration-200 hover:-translate-y-0.5 sm:p-5",
        "border-gold-500/20",
        tones.card,
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p
            className={cn(
              "text-[0.68rem] font-bold uppercase tracking-[0.09em]",
              tone === "maroon" ? "text-gold-200/80" : "text-brown-700/70",
            )}
          >
            {label}
          </p>
          <p
            className={cn(
              "mt-2.5 font-display text-[1.65rem] font-semibold leading-none tracking-tight number-tabular sm:text-[1.85rem]",
              tones.value,
            )}
          >
            {value}
          </p>
          {sub ? (
            <p
              className={cn(
                "mt-2 text-[0.7rem] leading-snug",
                tone === "maroon" ? "text-cream-200/65" : "text-brown-700/60",
              )}
            >
              {sub}
            </p>
          ) : null}
        </div>
        {Icon ? (
          <span
            className={cn(
              "flex size-10 shrink-0 items-center justify-center rounded-xl",
              tones.icon,
            )}
          >
            <Icon className="size-5" strokeWidth={1.8} aria-hidden="true" />
          </span>
        ) : null}
      </div>
    </div>
  );
}
