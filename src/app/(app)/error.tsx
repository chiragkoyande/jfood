"use client";

import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[60vh] items-center justify-center py-10">
      <div className="paper-panel w-full max-w-lg rounded-[10px] p-7 text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-[10px] border border-red-200 bg-red-50 text-red-700">
          <AlertTriangle className="size-6" />
        </div>
        <h1 className="mt-5 font-display text-2xl font-semibold text-maroon-900">
          This page could not load
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-brown-700/70">
          The data could not be fetched from the database. Check your connection and
          try again.
        </p>
        {process.env.NODE_ENV === "development" ? (
          <pre className="mt-4 max-h-24 overflow-auto rounded-lg bg-brown-900 p-3 text-left text-[0.8rem] text-cream-100">
            {error.message}
          </pre>
        ) : null}
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button onClick={reset} icon={<RotateCcw className="size-4" />}>
            Try again
          </Button>
          <Link
            href="/dashboard"
            className="inline-flex min-h-11 items-center rounded-lg border border-gold-500/35 bg-white/80 px-4 text-sm font-semibold text-maroon-800 hover:bg-gold-50"
          >
            Back to dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
