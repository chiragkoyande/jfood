"use client";

import {
  memo,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CircleCheck,
  ClipboardPaste,
  Eraser,
} from "lucide-react";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Field, Textarea } from "@/components/ui/field";
import {
  analyseOrderNote,
  type OrderNoteItem,
  type OrderNoteLine,
  type OrderNoteProduct,
} from "@/lib/order-note";
import { cn, formatINR, formatKg, formatKgGm } from "@/lib/utils";

/**
 * The note editor keeps its own state so typing only re-renders this card.
 * Analysis follows the deferred value, which keeps the textarea responsive on
 * slower phones even when a long note is pasted in one go.
 */
type QuickOrderNoteProps = {
  products: OrderNoteProduct[];
  addedProductIds: string[];
  onApply: (items: OrderNoteItem[]) => void;
};

export const QuickOrderNote = memo(function QuickOrderNote({
  products,
  addedProductIds,
  onApply,
}: QuickOrderNoteProps) {
  const [note, setNote] = useState("");
  const [appliedNote, setAppliedNote] = useState("");
  const [queuedNote, setQueuedNote] = useState("");
  const deferredNote = useDeferredValue(queuedNote);

  // Wait for a short pause before parsing. A long pasted note then costs one
  // analysis pass instead of one per keystroke, and the textarea always paints
  // the typed character immediately.
  useEffect(() => {
    const timer = window.setTimeout(() => setQueuedNote(note), 120);
    return () => window.clearTimeout(timer);
  }, [note]);

  const analysis = useMemo(
    () => analyseOrderNote(deferredNote, products),
    [deferredNote, products],
  );

  const pendingAnalysis = deferredNote !== note;
  const trimmedNote = note.trim();
  const analysisIsCurrent = !pendingAnalysis;

  const addedIds = new Set(addedProductIds);
  const newCount = analysis.items.filter(
    (item) => !addedIds.has(item.product.id),
  ).length;
  const updateCount = analysis.items.length - newCount;
  const applied = trimmedNote.length > 0 && trimmedNote === appliedNote;
  const applyLabel =
    analysis.items.length === 0
      ? "Nothing to apply"
      : newCount === 0
        ? `Update ${itemLabel(updateCount)}`
        : updateCount === 0
          ? `Add ${itemLabel(newCount)}`
          : `Apply ${itemLabel(analysis.items.length)}`;

  function clearNote() {
    setNote("");
    setAppliedNote("");
  }

  function applyNote() {
    if (!analysisIsCurrent || analysis.items.length === 0) return;
    onApply(analysis.items);
    setAppliedNote(trimmedNote);
  }

  return (
    <Card>
      <CardHeader
        title="Quick order from a note"
        description="Paste the customer's message. Products, kilograms and grams are read automatically, then added to the Faral items below."
        icon={<ClipboardPaste className="size-4" />}
        action={
          trimmedNote ? (
            pendingAnalysis ? (
              <Badge className="border-gold-500/25 bg-cream-100 text-brown-700">
                Reading…
              </Badge>
            ) : analysis.items.length === 0 ? (
              <Badge className="border-amber-300/70 bg-amber-50 text-amber-800">
                Needs review
              </Badge>
            ) : analysis.problems.length > 0 ? (
              <Badge className="border-amber-300/70 bg-amber-50 text-amber-800">
                {analysis.items.length} ready · {analysis.problems.length} skipped
              </Badge>
            ) : (
              <Badge className="border-emerald-200 bg-emerald-50 text-emerald-700">
                {analysis.items.length} ready
              </Badge>
            )
          ) : null
        }
      />
      <CardBody className="space-y-3" aria-busy={pendingAnalysis}>
        <Field
          label="Customer's order note"
          htmlFor="quick-order-note"
          hint={
            <>
              One item per line. Accepts <NoteCode>2kg</NoteCode>,{" "}
              <NoteCode>500 gm</NoteCode> and <NoteCode>1 1/2kg</NoteCode>.{" "}
              <strong className="font-semibold text-brown-800">
                1/2 kg is read as 1&frac12; kg (1 kg 500 gm)
              </strong>
              ; write <NoteCode>0.5kg</NoteCode> or <NoteCode>500 gm</NoteCode>{" "}
              for half a kilo.
            </>
          }
        >
          <Textarea
            id="quick-order-note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder={
              "Besan ladu 1/2kg\nAnarase 1kg\nKaranji 2kg\nShankarpali 1kg\nChivada 2kg\nChakali 2kg"
            }
            rows={7}
            maxLength={4000}
            spellCheck={false}
            className="font-mono text-[0.78rem] leading-6"
          />
        </Field>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[0.65rem] text-brown-700/45">
            {pendingAnalysis
              ? "Reading the note…"
              : trimmedNote
                ? `${analysis.lines.length} ${
                    analysis.lines.length === 1 ? "line" : "lines"
                  } read. Nothing changes until you apply.`
                : "The note is only analysed — it does not change the order until you apply it."}
          </p>
          {note ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={clearNote}
              icon={<Eraser className="size-3.5" />}
            >
              Clear note
            </Button>
          ) : null}
        </div>

        {trimmedNote && deferredNote.trim() ? (
          <div
            className={cn(
              "overflow-hidden rounded-xl border border-cream-300 bg-white/80 transition-opacity",
              pendingAnalysis && "opacity-60",
            )}
          >
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-cream-200 bg-cream-50/80 px-3 py-2">
              <p className="text-[0.64rem] font-bold uppercase tracking-[0.09em] text-brown-700/60">
                Note check
              </p>
              <Badge
                className={
                  analysis.items.length > 0
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-amber-300/70 bg-amber-50 text-amber-800"
                }
              >
                {itemLabel(analysis.items.length)} matched
              </Badge>
              {analysis.problems.length > 0 ? (
                <Badge className="border-amber-300/70 bg-amber-50 text-amber-800">
                  {analysis.problems.length} skipped
                </Badge>
              ) : null}
              {applied ? (
                <Badge className="border-emerald-300 bg-emerald-50 text-emerald-700">
                  <Check className="size-3" /> Applied
                </Badge>
              ) : null}
              <span className="ml-auto text-[0.7rem] font-semibold tabular-nums text-brown-800">
                {formatKg(analysis.totalKg)} · {formatINR(analysis.subtotal)}
              </span>
            </div>

            <ul className="divide-y divide-cream-200/80">
              {analysis.lines.map((line) => (
                <QuickNoteResult key={line.key} line={line} />
              ))}
            </ul>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-cream-200 bg-cream-50/60 px-3 py-2.5">
              <p className="max-w-[28rem] text-[0.65rem] leading-relaxed text-brown-700/55">
                {analysis.problems.length > 0
                  ? "Skipped lines are left out. Add those products to the catalogue or correct the note."
                  : "Matched quantities fill the Faral items below; items not in the note stay as they are. Saved rates on an edited order are kept."}
              </p>
              <Button
                type="button"
                size="sm"
                onClick={applyNote}
                disabled={pendingAnalysis || analysis.items.length === 0}
                icon={<ArrowRight className="size-3.5" />}
              >
                {applied ? "Apply again" : applyLabel}
              </Button>
            </div>
          </div>
        ) : null}
      </CardBody>
    </Card>
  );
});

function QuickNoteResult({ line }: { line: OrderNoteLine }) {
  const matched = line.status === "matched";

  return (
    <li
      className={cn(
        "flex items-start gap-2.5 px-3 py-2.5",
        !matched && "bg-amber-50/35",
      )}
    >
      {matched ? (
        <CircleCheck className="mt-0.5 size-4 shrink-0 text-emerald-600" />
      ) : (
        <AlertCircle className="mt-0.5 size-4 shrink-0 text-amber-600" />
      )}

      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-semibold text-maroon-900">
          {line.productName || line.noteName || "Unnamed line"}
        </p>
        <p className="mt-0.5 text-[0.65rem] leading-relaxed text-brown-700/60">
          {line.rawQuantity ? (
            <>
              <span className="font-mono">{line.rawQuantity}</span>
              {line.quantityKg !== null ? (
                <> → {formatKgGm(line.quantityKg)}</>
              ) : null}
            </>
          ) : null}
          {line.productName &&
          line.noteName &&
          line.productName.toLowerCase() !== line.noteName.toLowerCase() ? (
            <span> · from “{line.noteName}”</span>
          ) : null}
        </p>
        {line.message ? (
          <p className="mt-0.5 text-[0.65rem] leading-relaxed text-amber-800">
            {line.message}
          </p>
        ) : null}
      </div>

      <div className="shrink-0 text-right">
        {matched && line.amount !== null ? (
          <p className="font-display text-sm font-semibold tabular-nums text-maroon-900">
            {formatINR(line.amount)}
          </p>
        ) : line.status === "unknown-product" ||
          line.status === "inactive-product" ? (
          <Link
            href="/products"
            className="text-[0.65rem] font-semibold text-maroon-700 underline underline-offset-2"
          >
            Products
          </Link>
        ) : null}
      </div>
    </li>
  );
}

function NoteCode({ children }: { children: ReactNode }) {
  return (
    <code className="rounded bg-cream-100 px-1 py-0.5 font-mono text-[0.66rem] text-brown-800">
      {children}
    </code>
  );
}

function itemLabel(count: number): string {
  return `${count} ${count === 1 ? "item" : "items"}`;
}
