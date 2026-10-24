"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  ClipboardList,
  Cookie,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Settings,
  Users,
} from "lucide-react";
import { Modal } from "@/components/ui/modal";
import { BrandLockup, Ornament } from "@/components/ui/brand";
import { signOutAction } from "@/lib/actions/auth";
import { cn, getInitials } from "@/lib/utils";
import type { SessionUser } from "@/types";

const PRIMARY = [
  { label: "Home", href: "/dashboard", icon: LayoutDashboard },
  { label: "Orders", href: "/orders", icon: ClipboardList },
  { label: "New", href: "/orders/new", icon: Plus },
  { label: "Clients", href: "/customers", icon: Users },
];

const MORE = [
  { label: "Products", href: "/products", icon: Cookie, description: "Catalogue & prices" },
  { label: "Reports", href: "/reports", icon: BarChart3, description: "Sales by product" },
  { label: "Business Settings", href: "/settings", icon: Settings, description: "Brand, receipt & team" },
];

function activeFor(pathname: string, href: string) {
  if (href === "/orders") {
    return (
      pathname === "/orders" ||
      (pathname.startsWith("/orders/") &&
        !pathname.startsWith("/orders/new") &&
        !pathname.endsWith("/edit"))
    );
  }
  if (href === "/orders/new") return pathname === "/orders/new";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function MobileNav({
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
  const [menuOpen, setMenuOpen] = useState(false);
  const moreActive = MORE.some((item) => activeFor(pathname, item.href));

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  return (
    <>
      <nav
        className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-gold-500/20 bg-maroon-950 px-2 pt-1.5 lg:hidden"
        aria-label="Mobile navigation"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 items-end">
          {PRIMARY.map((item) => {
            const Icon = item.icon;
            const active = activeFor(pathname, item.href);
            const central = item.href === "/orders/new";

            if (central) {
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="flex min-h-14 flex-col items-center justify-end gap-0.5 pb-1"
                  aria-current={active ? "page" : undefined}
                >
                  <span
                    className={cn(
                      "-mt-5 flex size-12 items-center justify-center rounded-full border-4 border-maroon-950 bg-gradient-to-b from-gold-300 to-gold-500 text-maroon-950 shadow-[0_8px_22px_-8px_rgba(198,140,51,0.9)] transition-transform",
                      active && "scale-105",
                    )}
                  >
                    <Icon className="size-5" strokeWidth={2.4} />
                  </span>
                  <span className="text-[0.58rem] font-bold uppercase tracking-wider text-gold-300">
                    New
                  </span>
                </Link>
              );
            }

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-end gap-1 pb-1.5 text-[0.58rem] font-bold uppercase tracking-wider transition",
                  active ? "text-gold-200" : "text-cream-200/45",
                )}
                aria-current={active ? "page" : undefined}
              >
                <Icon className="size-5" strokeWidth={active ? 2.1 : 1.7} />
                {item.label}
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className={cn(
              "flex min-h-14 flex-col items-center justify-end gap-1 pb-1.5 text-[0.58rem] font-bold uppercase tracking-wider transition",
              moreActive ? "text-gold-200" : "text-cream-200/45",
            )}
            aria-haspopup="dialog"
          >
            <Menu className="size-5" strokeWidth={1.8} />
            More
          </button>
        </div>
      </nav>

      <Modal
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        title="Jagruti Foods"
        description="Private business workspace"
        size="sm"
      >
        <div className="space-y-5">
          <BrandLockup
            name={businessName}
            tagline={tagline}
            logoUrl={logoUrl}
            compact
          />
          <Ornament className="mx-auto" />

          <div className="space-y-1.5">
            {MORE.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="flex min-h-12 items-center gap-3 rounded-xl border border-cream-200 bg-white/70 px-3.5 transition hover:border-gold-500/40 hover:bg-gold-50"
                >
                  <span className="flex size-9 items-center justify-center rounded-lg border border-gold-500/20 bg-gold-50 text-gold-700">
                    <Icon className="size-4" />
                  </span>
                  <span className="flex-1">
                    <span className="block text-sm font-semibold text-maroon-900">
                      {item.label}
                    </span>
                    <span className="block text-[0.68rem] text-brown-700/60">
                      {item.description}
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>

          <div className="rounded-xl border border-cream-200 bg-cream-100/70 p-3.5">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-full bg-maroon-800 font-display text-sm font-semibold text-gold-200">
                {getInitials(user.profile.full_name)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-maroon-900">
                  {user.profile.full_name}
                </p>
                <p className="text-[0.65rem] uppercase tracking-wide text-brown-700/60">
                  {user.profile.role} · {user.email}
                </p>
              </div>
            </div>
            <form action={signOutAction} className="mt-3">
              <button
                type="submit"
                className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 text-xs font-semibold text-red-800 transition hover:bg-red-100"
              >
                <LogOut className="size-3.5" /> Log out
              </button>
            </form>
          </div>
          <p className="text-center text-[0.65rem] text-brown-700/45">
            {businessName} · Staff access only
          </p>
        </div>
      </Modal>
    </>
  );
}
