"use client";

import { useEffect, useState } from "react";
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
  Menu,
  Plus,
  Settings,
  Users,
  Wallet,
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
  { label: "Production", href: "/production", icon: ChefHat, description: "Kitchen board & delivery sheet" },
  { label: "Payments", href: "/payments", icon: Wallet, description: "Dues, receipts & balances" },
  { label: "Inbox", href: "/inbox", icon: Inbox, description: "Online order requests" },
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
                  className="flex min-h-14 flex-col items-center justify-end gap-1 pb-1"
                  aria-current={active ? "page" : undefined}
                >
                  <span
                    className={cn(
                      "-mt-4 flex size-10 items-center justify-center rounded-md border border-gold-600 bg-gold-500 text-maroon-950",
                      active && "bg-gold-400",
                    )}
                  >
                    <Icon className="size-5" strokeWidth={2.2} />
                  </span>
                  <span className="text-[0.9rem] font-medium text-gold-300">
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
                  "flex min-h-14 flex-col items-center justify-end gap-1 pb-1.5 text-[0.9rem] font-medium transition",
                  active ? "text-gold-200" : "text-cream-200/45",
                )}
                aria-current={active ? "page" : undefined}
              >
                <Icon className="size-5" strokeWidth={active ? 2.1 : 1.6} />
                {item.label}
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className={cn(
              "flex min-h-14 flex-col items-center justify-end gap-1 pb-1.5 text-[0.9rem] font-medium transition",
              moreActive ? "text-gold-200" : "text-cream-200/45",
            )}
            aria-haspopup="dialog"
          >
            <Menu className="size-5" strokeWidth={1.7} />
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

          <div className="space-y-1">
            {MORE.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className="flex min-h-12 items-center gap-3 rounded-md border-b border-maroon-900/10 px-2 transition hover:bg-cream-100"
                >
                  <Icon className="size-4 shrink-0 text-gold-700" />
                  <span className="flex-1">
                    <span className="block text-[0.92rem] font-medium text-maroon-900">
                      {item.label}
                    </span>
                    <span className="block text-[0.8rem] text-brown-700/65">
                      {item.description}
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>

          <div className="rounded-md border border-maroon-900/15 p-3.5">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-full bg-maroon-800 font-display text-[0.9rem] font-medium text-gold-200">
                {getInitials(user.profile.full_name)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[0.92rem] font-medium text-maroon-900">
                  {user.profile.full_name}
                </p>
                <p className="truncate text-[0.75rem] capitalize text-brown-700/60">
                  {user.profile.role} · {user.email}
                </p>
              </div>
            </div>
            <form action={signOutAction} className="mt-3">
              <button
                type="submit"
                className="flex min-h-10 w-full items-center justify-center gap-2 rounded-md border border-red-300 bg-red-50 text-[0.9rem] font-medium text-red-800 transition hover:bg-red-100"
              >
                <LogOut className="size-3.5" /> Log out
              </button>
            </form>
          </div>
          <p className="text-center text-[0.75rem] text-brown-700/45">
            {businessName} · Staff access only
          </p>
        </div>
      </Modal>
    </>
  );
}
