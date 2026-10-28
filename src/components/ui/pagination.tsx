"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function Pagination({
  page,
  pageCount,
  total,
  label = "records",
}: {
  page: number;
  pageCount: number;
  total: number;
  label?: string;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  function hrefFor(target: number) {
    const params = new URLSearchParams(searchParams.toString());
    if (target <= 1) params.delete("page");
    else params.set("page", String(target));
    const query = params.toString();
    return query ? `${pathname}?${query}` : pathname;
  }

  if (pageCount <= 1) {
    return (
      <p className="text-[0.9rem] text-brown-700/65">
        {total.toLocaleString("en-IN")} {label}
      </p>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-[0.9rem] text-brown-700/65">
        Page <span className="font-semibold text-brown-800">{page}</span> of{" "}
        {pageCount} · {total.toLocaleString("en-IN")} {label}
      </p>
      <div className="flex items-center gap-1.5">
        <Link
          href={hrefFor(page - 1)}
          aria-disabled={page <= 1}
          tabIndex={page <= 1 ? -1 : undefined}
          className={cn(
            "inline-flex min-h-9 items-center gap-1 rounded-md border border-maroon-900/20 bg-cream-50 px-3 text-[0.9rem] font-medium text-brown-700",
            page <= 1
              ? "pointer-events-none opacity-40"
              : "hover:border-maroon-900/35 hover:bg-cream-100",
          )}
        >
          <ChevronLeft className="size-3.5" /> Previous
        </Link>
        <Link
          href={hrefFor(page + 1)}
          aria-disabled={page >= pageCount}
          tabIndex={page >= pageCount ? -1 : undefined}
          className={cn(
            "inline-flex min-h-9 items-center gap-1 rounded-md border border-maroon-900/20 bg-cream-50 px-3 text-[0.9rem] font-medium text-brown-700",
            page >= pageCount
              ? "pointer-events-none opacity-40"
              : "hover:border-maroon-900/35 hover:bg-cream-100",
          )}
        >
          Next <ChevronRight className="size-3.5" />
        </Link>
      </div>
    </div>
  );
}
