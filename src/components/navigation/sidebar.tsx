"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  ChefHat,
  ClipboardList,
  Cookie,
  Inbox,
  LayoutDashboard,
  LogOut,
  Plus,
  Settings,
  Users,
  Wallet,
} from "lucide-react";
import { BrandLockup, Ornament } from "@/components/ui/brand";
import { GlobalSearchHint } from "@/components/navigation/global-search-hint";
import { signOutAction } from "@/lib/actions/auth";
import { cn, getInitials } from "@/lib/utils";
import type { SessionUser } from "@/types";

const NAV = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Quick Order", href: "/orders/new", icon: Plus },
  { label: "All Orders", href: "/orders", icon: ClipboardList },
  { label: "Production", href: "/production", icon: ChefHat },
  { label: "Payments", href: "/payments", icon: Wallet },
  { label: "Inbox", href: "/inbox", icon: Inbox },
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
  return pathname === href || pathname.startsWith(`${href}/`);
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
      <div className="border-b border-white/10 px-5 pb-5 pt-6">
        <BrandLockup
          name={businessName}
          tagline={tagline}
          logoUrl={logoUrl}
          variant="dark"
        />
        <Ornament className="mt-4" color="gold" />
      </div>

      <nav
        className="flex-1 overflow-y-auto px-3 py-5"
        aria-label="Main navigation"
      >
        <p className="mb-2 px-3 text-[0.92rem] font-medium text-cream-200/45">
          Workspace
        </p>
        <ul className="space-y-0.5">
          {NAV.map((item) => {
            const active = isActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group relative flex min-h-11 items-center gap-3 rounded-md px-3 text-[0.92rem] font-medium transition-colors",
                    active
                      ? "bg-cream-50/8 text-cream-50"
                      : "text-cream-200/60 hover:bg-white/5 hover:text-cream-50",
                  )}
                >
                  <span
                    className={cn(
                      "absolute left-0 top-1/2 h-5 w-[2px] -translate-y-1/2 bg-gold-400 transition-opacity",
                      active ? "opacity-100" : "opacity-0",
                    )}
                    aria-hidden="true"
                  />
                  <Icon
                    className={cn(
                      "size-[18px] shrink-0 transition-colors",
                      active
                        ? "text-gold-300"
                        : "text-cream-200/40 group-hover:text-gold-300/80",
                    )}
                    strokeWidth={1.7}
                  />
                  <span>{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="mt-6 px-3">
          <GlobalSearchHint />
        </div>
      </nav>

      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-2.5 rounded-md px-2 py-2">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-gold-400/30 bg-gold-400/10 font-display text-[0.8rem] font-medium text-gold-200">
            {getInitials(user.profile.full_name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[0.9rem] font-medium text-cream-50">
              {user.profile.full_name}
            </p>
            <p className="truncate text-[0.75rem] capitalize text-gold-300/65">
              {user.profile.role}
            </p>
          </div>
          <form action={signOutAction}>
            <button
              type="submit"
              className="flex size-9 items-center justify-center rounded-md text-cream-200/50 transition hover:bg-white/8 hover:text-gold-200"
              aria-label="Log out"
              title="Log out"
            >
              <LogOut className="size-4" />
            </button>
          </form>
        </div>
        <p className="mt-1 px-2 text-[0.9rem] text-cream-200/30">
          {businessName} · Staff only
        </p>
      </div>
    </aside>
  );
}
