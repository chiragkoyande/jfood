"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Badge } from "@/components/ui/badge";
import {
  createFestivalCutoffAction,
  deleteFestivalCutoffAction,
} from "@/lib/actions/operations";
import { formatDate, todayISO } from "@/lib/dates";
import type { ActionState, FestivalCutoff } from "@/types";

const initialState: ActionState = { ok: false };

export function FestivalCutoffManager({
  cutoffs,
  canManage,
}: {
  cutoffs: FestivalCutoff[];
  canManage: boolean;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, pending] = useActionState(
    createFestivalCutoffAction,
    initialState,
  );
  const [deleting, startDelete] = useTransition();
  const [title, setTitle] = useState("");
  const [orderBy, setOrderBy] = useState(todayISO());
  const [deliveryFrom, setDeliveryFrom] = useState(todayISO());
  const [deliveryTo, setDeliveryTo] = useState(todayISO());
  const [note, setNote] = useState("");

  useEffect(() => {
    if (state.ok && state.message) {
      toast.success(state.message);
      formRef.current?.reset();
      setTitle("");
      setNote("");
      setOrderBy(todayISO());
      setDeliveryFrom(todayISO());
      setDeliveryTo(todayISO());
      router.refresh();
    }
  }, [state, router]);

  const fieldErrors = state.fieldErrors ?? {};

  function remove(cutoff: FestivalCutoff) {
    startDelete(async () => {
      const result = await deleteFestivalCutoffAction(cutoff.id);
      if (result.ok) {
        toast.success(result.message ?? "Cut-off removed.");
        router.refresh();
      } else {
        toast.error(result.error ?? "Could not remove the cut-off.");
      }
    });
  }

  return (
    <div className="space-y-4">
      {cutoffs.length === 0 ? (
        <p className="border border-dashed border-maroon-900/20 px-4 py-5 text-[0.92rem] leading-relaxed text-brown-700/60">
          No festival cut-offs yet. Add the order-by date for Diwali, Ganpati
          or any other batch so the kitchen board and the public request form
          can warn customers in time.
        </p>
      ) : (
        <ul className="divide-y divide-maroon-900/10 border-y border-maroon-900/12">
          {cutoffs.map((cutoff) => {
            const closed = cutoff.order_by < todayISO();
            const finished = cutoff.delivery_to < todayISO();
            return (
              <li
                key={cutoff.id}
                className="flex flex-wrap items-start justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[0.98rem] font-medium text-brown-900">
                      {cutoff.title}
                    </p>
                    <Badge
                      className={
                        finished
                          ? "border-stone-400/60 text-stone-600"
                          : closed
                            ? "border-amber-700/50 text-amber-800"
                            : "border-leaf-600/50 text-leaf-600"
                      }
                    >
                      {finished
                        ? "Past"
                        : closed
                          ? "Order window closed"
                          : "Taking orders"}
                    </Badge>
                  </div>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.88rem] text-brown-700/65">
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays className="size-3" />
                      Order by {formatDate(cutoff.order_by)}
                    </span>
                    <span>
                      Deliveries {formatDate(cutoff.delivery_from)} —{" "}
                      {formatDate(cutoff.delivery_to)}
                    </span>
                  </p>
                  {cutoff.note ? (
                    <p className="mt-1 text-[0.85rem] leading-relaxed text-brown-700/50">
                      {cutoff.note}
                    </p>
                  ) : null}
                </div>

                {canManage ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    loading={deleting}
                    onClick={() => remove(cutoff)}
                    className="text-red-800 hover:bg-red-50"
                  >
                    <Trash2 className="size-3.5" /> Remove
                  </Button>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      {canManage ? (
        <form
          ref={formRef}
          action={formAction}
          className="space-y-4 border-t border-maroon-900/12 pt-4"
          noValidate
        >
          <p className="text-[0.78rem] font-medium text-brown-700/45">
            Add a cut-off
          </p>

          {state.error ? (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-[0.88rem] font-medium text-red-800"
            >
              {state.error}
            </p>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Occasion"
              htmlFor="cutoff-title"
              required
              error={fieldErrors.title}
              className="sm:col-span-2"
            >
              <Input
                id="cutoff-title"
                name="title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                maxLength={120}
                placeholder="Diwali Faral 2026"
                disabled={pending}
                aria-invalid={Boolean(fieldErrors.title)}
              />
            </Field>
            <Field
              label="Order by"
              htmlFor="cutoff-order-by"
              required
              error={fieldErrors.orderBy}
              hint="The last day customers can place an order."
            >
              <Input
                id="cutoff-order-by"
                name="orderBy"
                type="date"
                value={orderBy}
                onChange={(event) => setOrderBy(event.target.value)}
                disabled={pending}
                aria-invalid={Boolean(fieldErrors.orderBy)}
              />
            </Field>
            <Field
              label="Note"
              htmlFor="cutoff-note"
              error={fieldErrors.note}
              hint="Optional, shown on the kitchen board and public form."
            >
              <Input
                id="cutoff-note"
                name="note"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                maxLength={500}
                placeholder="Limited batches; pickup from Badlapur (E)"
                disabled={pending}
              />
            </Field>
            <Field
              label="Delivery window starts"
              htmlFor="cutoff-delivery-from"
              required
              error={fieldErrors.deliveryFrom}
            >
              <Input
                id="cutoff-delivery-from"
                name="deliveryFrom"
                type="date"
                value={deliveryFrom}
                onChange={(event) => setDeliveryFrom(event.target.value)}
                disabled={pending}
                aria-invalid={Boolean(fieldErrors.deliveryFrom)}
              />
            </Field>
            <Field
              label="Delivery window ends"
              htmlFor="cutoff-delivery-to"
              required
              error={fieldErrors.deliveryTo}
            >
              <Input
                id="cutoff-delivery-to"
                name="deliveryTo"
                type="date"
                value={deliveryTo}
                onChange={(event) => setDeliveryTo(event.target.value)}
                disabled={pending}
                aria-invalid={Boolean(fieldErrors.deliveryTo)}
              />
            </Field>
          </div>

          <div className="flex justify-end">
            <Button type="submit" variant="secondary" loading={pending}>
              <Plus className="size-4" /> Add cut-off
            </Button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
