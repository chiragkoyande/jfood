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
    "bg-maroon-800 text-cream-50 border border-maroon-900 hover:bg-maroon-700 active:bg-maroon-900",
  secondary:
    "bg-cream-50 text-maroon-800 border border-maroon-900/18 hover:bg-cream-100 hover:border-maroon-900/30",
  outline:
    "bg-transparent text-brown-800 border border-maroon-900/25 hover:bg-cream-50 hover:border-maroon-900/40",
  ghost:
    "bg-transparent text-brown-700 border border-transparent hover:bg-cream-200/60 hover:text-maroon-800",
  gold:
    "bg-gold-500 text-maroon-950 border border-gold-600 hover:bg-gold-400 active:bg-gold-600",
  danger:
    "bg-red-800 text-white border border-red-900 hover:bg-red-700 active:bg-red-900",
  subtle:
    "bg-cream-200/70 text-brown-800 border border-maroon-900/10 hover:bg-cream-200",
};

const sizes: Record<Size, string> = {
  sm: "min-h-9 px-3 py-1.5 text-[0.9rem] gap-1.5 rounded-md",
  md: "min-h-11 px-4 py-2.5 text-[0.92rem] gap-2 rounded-lg",
  lg: "min-h-12 px-5 py-3 text-[0.95rem] gap-2 rounded-lg",
  icon: "size-10 rounded-lg",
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
    "inline-flex select-none items-center justify-center whitespace-nowrap font-medium transition-colors duration-150 disabled:pointer-events-none disabled:opacity-55",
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
