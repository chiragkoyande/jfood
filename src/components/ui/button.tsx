import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type Variant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "gold"
  | "danger"
  | "subtle";
type Size = "sm" | "md" | "lg" | "icon";

const variants: Record<Variant, string> = {
  primary:
    "bg-maroon-800 text-cream-50 shadow-sm hover:bg-maroon-700 active:bg-maroon-900 border border-maroon-900/20",
  secondary:
    "bg-white/80 text-maroon-800 border border-gold-500/35 shadow-sm hover:bg-gold-50 hover:border-gold-500/60",
  outline:
    "bg-transparent text-brown-800 border border-gold-500/40 hover:bg-gold-50/80 hover:border-gold-500/70",
  ghost:
    "bg-transparent text-brown-700 hover:bg-cream-200/70 hover:text-maroon-800",
  gold:
    "bg-gradient-to-b from-gold-300 to-gold-500 text-maroon-950 border border-gold-600/40 shadow-[0_6px_18px_-8px_rgba(198,140,51,0.75)] hover:from-gold-200 hover:to-gold-400 active:from-gold-400 active:to-gold-500",
  danger:
    "bg-red-700 text-white border border-red-800/40 shadow-sm hover:bg-red-600 active:bg-red-800",
  subtle:
    "bg-cream-200/70 text-brown-800 border border-cream-300 hover:bg-cream-200",
};

const sizes: Record<Size, string> = {
  sm: "min-h-9 px-3 py-1.5 text-xs gap-1.5 rounded-lg",
  md: "min-h-11 px-4 py-2.5 text-sm gap-2 rounded-xl",
  lg: "min-h-12 px-5 py-3 text-sm gap-2 rounded-xl",
  icon: "size-10 rounded-xl",
};

export function buttonClasses({
  variant = "primary",
  size = "md",
  className,
}: {
  variant?: Variant;
  size?: Size;
  className?: string;
} = {}) {
  return cn(
    "inline-flex items-center justify-center font-semibold tracking-[-0.01em] transition duration-150 disabled:pointer-events-none disabled:opacity-55 select-none whitespace-nowrap",
    variants[variant],
    sizes[size],
    className,
  );
}

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  icon,
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={buttonClasses({ variant, size, className })}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      ) : (
        icon
      )}
      {children}
    </button>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <Loader2
      className={cn("size-5 animate-spin text-gold-500", className)}
      aria-hidden="true"
    />
  );
}
