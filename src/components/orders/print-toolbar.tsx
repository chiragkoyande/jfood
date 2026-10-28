"use client";

import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";

export function PrintToolbar({
  backHref,
  title,
}: {
  backHref: string;
  title: string;
}) {
  return (
    <div className="no-print sticky top-0 z-20 border-b border-gold-500/20 bg-cream-50 px-4 py-2.5">
      <div className="mx-auto flex max-w-[210mm] items-center justify-between gap-3">
        <Link
          href={backHref}
          className={buttonClasses({ variant: "ghost", size: "sm" })}
        >
          <ArrowLeft className="size-3.5" /> Back
        </Link>
        <p className="min-w-0 truncate text-[0.88rem] font-semibold text-brown-700/60">
          {title}
        </p>
        <button
          type="button"
          onClick={() => window.print()}
          className={buttonClasses({ variant: "primary", size: "sm" })}
        >
          <Printer className="size-3.5" /> Print
        </button>
      </div>
    </div>
  );
}
