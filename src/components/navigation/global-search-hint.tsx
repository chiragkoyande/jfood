"use client";

import Link from "next/link";
import { Command, Search } from "lucide-react";

export function GlobalSearchHint() {
  return (
    <Link
      href="/orders"
      className="group flex min-h-10 items-center gap-2 rounded-xl border border-white/8 bg-white/[0.035] px-3 text-xs text-cream-200/40 transition hover:border-gold-400/20 hover:bg-white/[0.06] hover:text-cream-100"
    >
      <Search className="size-3.5 text-gold-300/50" aria-hidden="true" />
      <span>Find an order…</span>
      <span className="ml-auto hidden items-center gap-1 rounded border border-white/10 px-1.5 py-0.5 text-[0.55rem] text-cream-200/30 xl:inline-flex">
        <Command className="size-2.5" /> K
      </span>
    </Link>
  );
}
