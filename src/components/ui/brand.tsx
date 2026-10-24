import Link from "next/link";
import { cn } from "@/lib/utils";

export function BrandMark({
  logoUrl,
  size = 44,
  className,
  priority = false,
}: {
  logoUrl?: string | null;
  size?: number;
  className?: string;
  priority?: boolean;
}) {
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full",
        className,
      )}
      style={{ width: size, height: size }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={logoUrl || "/brand/jagruti-mark.svg"}
        alt=""
        width={size}
        height={size}
        className="size-full object-cover"
        loading={priority ? "eager" : "lazy"}
      />
    </span>
  );
}

export function BrandLockup({
  name,
  tagline,
  logoUrl,
  variant = "light",
  compact = false,
  href = "/dashboard",
}: {
  name: string;
  tagline?: string;
  logoUrl?: string | null;
  variant?: "light" | "dark";
  compact?: boolean;
  href?: string;
}) {
  return (
    <Link
      href={href}
      className="group flex min-w-0 items-center gap-3 rounded-xl outline-offset-4"
      aria-label={`${name} — dashboard`}
    >
      <BrandMark
        logoUrl={logoUrl}
        size={compact ? 38 : 46}
        className={
          variant === "dark"
            ? "ring-1 ring-gold-400/35 shadow-[0_4px_18px_-6px_rgba(0,0,0,0.55)]"
            : "ring-1 ring-gold-500/30 shadow-sm"
        }
        priority
      />
      <span className="min-w-0">
        <span
          className={cn(
            "block truncate font-display font-semibold uppercase leading-none tracking-[0.07em]",
            compact ? "text-[0.95rem]" : "text-[1.02rem]",
            variant === "dark" ? "text-gold-100" : "text-maroon-900",
          )}
        >
          {name}
        </span>
        {tagline ? (
          <span
            className={cn(
              "mt-1 block truncate text-[0.58rem] font-semibold uppercase tracking-[0.13em]",
              variant === "dark" ? "text-gold-300/65" : "text-brown-700/60",
            )}
          >
            {tagline}
          </span>
        ) : null}
      </span>
    </Link>
  );
}

export function Ornament({
  className,
  color = "gold",
}: {
  className?: string;
  color?: "gold" | "maroon";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2",
        color === "gold" ? "text-gold-500" : "text-maroon-700",
        className,
      )}
      aria-hidden="true"
    >
      <span className="h-px w-8 bg-current opacity-40" />
      <svg width="18" height="12" viewBox="0 0 18 12" fill="none">
        <path
          d="M9 1c1.3 2.6 3.2 4 6 4-2.8 0-4.7 1.4-6 4-1.3-2.6-3.2-4-6-4 2.8 0 4.7-1.4 6-4Z"
          stroke="currentColor"
          strokeWidth="1"
        />
        <circle cx="9" cy="6" r="1" fill="currentColor" />
      </svg>
      <span className="h-px w-8 bg-current opacity-40" />
    </span>
  );
}
