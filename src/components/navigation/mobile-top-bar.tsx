import Link from "next/link";
import { Plus } from "lucide-react";
import { BrandLockup } from "@/components/ui/brand";
import { buttonClasses } from "@/components/ui/button";
import { getInitials } from "@/lib/utils";
import type { SessionUser } from "@/types";

export function MobileTopBar({
  user,
  businessName,
  logoUrl,
}: {
  user: SessionUser;
  businessName: string;
  tagline: string;
  logoUrl: string | null;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-maroon-900/12 bg-cream-50 px-4 py-2.5 lg:hidden">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <BrandLockup
            name={businessName}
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
              className: "min-h-9 px-3",
            })}
            aria-label="Create a new order"
          >
            <Plus className="size-3.5" /> New order
          </Link>
          <Link
            href="/settings"
            className="flex size-9 items-center justify-center rounded-full border border-maroon-900/20 bg-cream-50 font-display text-[0.92rem] font-medium text-maroon-800"
            aria-label={`Settings for ${user.profile.full_name}`}
          >
            {getInitials(user.profile.full_name)}
          </Link>
        </div>
      </div>
    </header>
  );
}
