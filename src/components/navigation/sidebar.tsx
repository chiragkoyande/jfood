"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  ChefHat,
  ClipboardList,
  Cookie,
  LayoutDashboard,
  LogOut,
  Plus,
  Settings,
  Users,
} from "lucide-react";
import { BrandLockup } from "@/components/ui/brand";
import { GlobalSearchHint } from "@/components/navigation/global-search-hint";
import { signOutAction } from "@/lib/actions/auth";
import { cn, getInitials } from "@/lib/utils";
import type { SessionUser } from "@/types";

const NAV = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Quick Order", href: "/orders/new", icon: Plus },
  { label: "All Orders", href: "/orders", icon: ClipboardList },
  { label: "Customers", href: "/customers", icon: Users },
  { label: "Products", href: "/products", icon: Cookie },
  { label: "Reports", href: "/reports", icon: BarChart3 },
  { label: "Business Settings", href: "/settings", icon: Settings },
];

function isActive(pathname: string, href: string) {
  if (href === "/orders") {
    return (
      pathname === "/orders" ||
      (pathname.startsWith("/orders/") &&
        !pathname.startsWith("/orders/new") &&
        !pathname.endsWith("/edit"))
    );
  }
  if (href === "/orders/new") {
    return pathname === "/orders/new" || pathname.endsWith("/edit");
  }
  if (href === "/settings") return pathname.startsWith("/settings");
  return pathname === href;
}

export function Sidebar({
  user,
  businessName,
  tagline,
  logoUrl,
}: {
  user: SessionUser;
  businessName: string;
  tagline: string;
  logoUrl: string | null;
}) {
  const pathname = usePathname();

  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-[17rem] flex-col overflow-hidden bg-maroon-950 text-cream-100 lg:flex">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-[radial-gradient(circle_at_50%_0%,rgba(198,140,51,0.17),transparent_65%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 bottom-16 size-64 rounded-full border border-gold-500/10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 bottom-24 size-48 rounded-full border border-gold-500/10"
      />

      <div className="relative border-b border-white/8 px-5 pb-5 pt-6">
        <BrandLockup
          name={businessName}
          tagline={tagline}
          logoUrl={logoUrl}
          variant="dark"
        />
        <p className="mt-4 text-[0.58rem] font-bold uppercase tracking-[0.2em] text-gold-300/55">
          Private order management
        </p>
      </div>

      <nav
        className="relative flex-1 overflow-y-auto px-3 py-5"
        aria-label="Main navigation"
      >
        <p className="mb-2 px-3 text-[0.58rem] font-bold uppercase tracking-[0.18em] text-cream-200/35">
          Workspace
        </p>
        <ul className="space-y-1">
          {NAV.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group relative flex min-h-11 items-center gap-3 rounded-xl px-3 text-[0.82rem] font-semibold transition-colors",
                    active
                      ? "bg-cream-50/10 text-gold-100"
                      : "text-cream-200/65 hover:bg-white/5 hover:text-cream-50",
                  )}
                >
                  <span
                    className={cn(
                      "absolute left-0 top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-full bg-gold-400 transition-opacity",
                      active ? "opacity-100" : "opacity-0",
                    )}
                    aria-hidden="true"
                  />
                  <Icon
                    className={cn(
                      "size-[18px] shrink-0 transition-colors",
                      active
                        ? "text-gold-300"
                        : "text-cream-200/45 group-hover:text-gold-300/80",
                    )}
                    strokeWidth={1.8}
                  />
                  <span>{item.label}</span>
                  {item.href === "/orders/new" ? (
                    <span className="ml-auto rounded-md border border-gold-400/20 bg-gold-400/10 px-1.5 py-0.5 text-[0.55rem] font-bold uppercase tracking-wide text-gold-300/80">
                      Fast
                    </span>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="mt-6 px-3">
          <GlobalSearchHint />
        </div>
      </nav>

      <div className="relative border-t border-white/8 p-3">
        <div className="flex items-center gap-2.5 rounded-xl px-2 py-2">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-gold-400/30 bg-gold-400/10 font-display text-sm font-semibold text-gold-200">
            {getInitials(user.profile.full_name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-cream-50">
              {user.profile.full_name}
            </p>
            <p className="flex items-center gap-1.5 text-[0.6rem] font-semibold uppercase tracking-wider text-gold-300/55">
              <span className="size-1 rounded-full bg-gold-400" />
              {user.profile.role}
            </p>
          </div>
          <form action={signOutAction}>
            <button
              type="submit"
              className="flex size-9 items-center justify-center rounded-lg text-cream-200/55 transition hover:bg-white/8 hover:text-gold-200"
              aria-label="Log out"
              title="Log out"
            >
              <LogOut className="size-4" />
            </button>
          </form>
        </div>
        <p className="mt-1 flex items-center gap-1.5 px-2 text-[0.6rem] leading-relaxed text-cream-200/30">
          <ChefHat className="size-3" aria-hidden="true" />
          {businessName} · Staff only
        </p>
      </div>
    </aside>
  );
}
