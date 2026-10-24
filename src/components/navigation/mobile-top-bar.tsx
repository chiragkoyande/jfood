import Link from "next/link";
import { Plus } from "lucide-react";
import { BrandLockup } from "@/components/ui/brand";
import { buttonClasses } from "@/components/ui/button";
import { getInitials } from "@/lib/utils";
import type { SessionUser } from "@/types";

export function MobileTopBar({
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
  return (
    <header className="sticky top-0 z-30 border-b border-gold-500/15 bg-cream-50 px-4 py-2.5 lg:hidden">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <BrandLockup
            name={businessName}
            tagline={tagline}
            logoUrl={logoUrl}
            compact
          />
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/orders/new"
            className={buttonClasses({
              variant: "primary",
              size: "sm",
              className: "min-h-9 rounded-lg px-3",
            })}
            aria-label="Create a new order"
          >
            <Plus className="size-3.5" /> New order
          </Link>
          <Link
            href="/settings"
            className="flex size-9 items-center justify-center rounded-full border border-gold-500/25 bg-white/80 font-display text-xs font-semibold text-maroon-800"
            aria-label={`Settings for ${user.profile.full_name}`}
          >
            {getInitials(user.profile.full_name)}
          </Link>
        </div>
      </div>
    </header>
  );
}
