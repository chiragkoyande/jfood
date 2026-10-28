"use client";

import { useActionState, useEffect, useState } from "react";
import {
  CheckCircle2,
  Minus,
  Phone,
  Plus,
  Send,
  ShoppingBasket,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { submitOrderRequestAction } from "@/lib/actions/operations";
import { productNameMr } from "@/lib/constants";
import { todayISO } from "@/lib/dates";
import { formatINR, formatPricePerKg, roundQuantity } from "@/lib/utils";
import type { ActionState } from "@/types";

export type RequestProduct = {
  id: string;
  name: string;
  pricePerKg: number;
  imageUrl: string | null;
  description: string | null;
};

const initialState: ActionState = { ok: false };

export function RequestForm({
  products,
  mobile,
  whatsapp,
}: {
  products: RequestProduct[];
  mobile: string;
  whatsapp: string;
}) {
  const [state, formAction, pending] = useActionState(
    submitOrderRequestAction,
    initialState,
  );
  const [picked, setPicked] = useState<Record<string, string>>({});
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (state.ok) setSent(true);
  }, [state]);

  const itemPayload = Object.entries(picked)
    .map(([productId, quantity]) => ({
      productId,
      quantityKg: Number(quantity),
    }))
    .filter(
      (item) => Number.isFinite(item.quantityKg) && item.quantityKg > 0,
    );

  const pickedCount = itemPayload.length;
  const fieldErrors = state.fieldErrors ?? {};

  if (sent && state.ok) {
    return (
      <div className="paper-panel p-6 text-center sm:p-10">
        <span className="mx-auto flex size-12 items-center justify-center rounded-full border border-leaf-500/40 bg-leaf-50 text-leaf-600">
          <CheckCircle2 className="size-6" />
        </span>
        <h2 className="mt-4 font-display text-[1.7rem] font-medium leading-tight text-maroon-900">
          Request received
        </h2>
        {state.requestNumber ? (
          <p className="mt-2 font-mono text-[0.95rem] text-gold-800">
            {state.requestNumber}
          </p>
        ) : null}
        <p className="mx-auto mt-3 max-w-md text-[0.98rem] leading-relaxed text-brown-700/75">
          {state.message ??
            "We have your request and will call to confirm the items, delivery date and payment."}
        </p>
        <p className="mx-auto mt-2 max-w-md text-[0.9rem] leading-relaxed text-brown-700/55">
          Nothing is booked yet — the kitchen will confirm your order on the
          phone before it is prepared.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <a
            href={`tel:${mobile.replace(/[^\d+]/g, "")}`}
            className="inline-flex min-h-11 items-center gap-2 rounded-md border border-maroon-900/20 px-4 text-[0.92rem] font-medium text-brown-800 hover:bg-cream-100"
          >
            <Phone className="size-4" /> Call {mobile}
          </a>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setPicked({});
              setSent(false);
            }}
          >
            Send another request
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-5" noValidate>
      <div className="hidden" aria-hidden="true">
        <label htmlFor="request-website">Website</label>
        <input
          id="request-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <input type="hidden" name="items" value={JSON.stringify(itemPayload)} />

      {state.error ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[0.92rem] font-medium text-red-800"
        >
          <Send className="mt-0.5 size-4 shrink-0" />
          <div>
            <p>{state.error}</p>
            {Object.keys(fieldErrors).length > 0 ? (
              <p className="mt-1 text-[0.85rem] font-normal text-red-700/80">
                {Object.keys(fieldErrors).length} field
                {Object.keys(fieldErrors).length === 1 ? "" : "s"} need
                attention.
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      <section className="paper-panel overflow-hidden">
        <div className="border-b border-maroon-900/10 px-4 py-3.5 sm:px-5">
          <p className="flex items-center gap-2 font-mono text-[0.82rem] font-medium text-gold-700">
            <span>01</span>
            <span className="h-px w-5 bg-gold-500/60" aria-hidden="true" />
            <span>Your details</span>
          </p>
          <h2 className="mt-1 font-display text-[1.3rem] font-medium leading-tight text-maroon-900">
            Who is this order for?
          </h2>
        </div>
        <div className="grid gap-4 px-4 py-4 sm:grid-cols-2 sm:px-5">
          <Field
            label="Name"
            htmlFor="request-name"
            required
            error={fieldErrors.name}
          >
            <Input
              id="request-name"
              name="name"
              autoComplete="name"
              required
              maxLength={120}
              placeholder="Your full name"
              aria-invalid={Boolean(fieldErrors.name)}
              disabled={pending}
            />
          </Field>
          <Field
            label="Mobile"
            htmlFor="request-mobile"
            required
            error={fieldErrors.mobile}
            hint="We call this number to confirm."
          >
            <Input
              id="request-mobile"
              name="mobile"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              required
              maxLength={20}
              placeholder="10-digit mobile"
              aria-invalid={Boolean(fieldErrors.mobile)}
              disabled={pending}
            />
          </Field>
          <Field
            label="WhatsApp"
            htmlFor="request-whatsapp"
            error={fieldErrors.whatsapp}
            hint="Optional, if it is different from the mobile."
          >
            <Input
              id="request-whatsapp"
              name="whatsapp"
              type="tel"
              inputMode="tel"
              maxLength={20}
              disabled={pending}
            />
          </Field>
          <Field
            label="Delivery area / address"
            htmlFor="request-address"
            error={fieldErrors.address}
          >
            <Input
              id="request-address"
              name="address"
              maxLength={500}
              placeholder="Building, area, Badlapur"
              disabled={pending}
            />
          </Field>
        </div>
      </section>

      <section className="paper-panel overflow-hidden">
        <div className="border-b border-maroon-900/10 px-4 py-3.5 sm:px-5">
          <p className="flex items-center gap-2 font-mono text-[0.82rem] font-medium text-gold-700">
            <span>02</span>
            <span className="h-px w-5 bg-gold-500/60" aria-hidden="true" />
            <span>The Faral</span>
          </p>
          <h2 className="mt-1 font-display text-[1.3rem] font-medium leading-tight text-maroon-900">
            What would you like?
          </h2>
          {fieldErrors.items ? (
            <p className="mt-1.5 text-[0.9rem] font-medium text-red-700" role="alert">
              {fieldErrors.items}
            </p>
          ) : (
            <p className="mt-1 text-[0.9rem] text-brown-700/60">
              Choose products and set an approximate quantity in kilograms.
            </p>
          )}
        </div>

        {products.length === 0 ? (
          <p className="px-4 py-6 text-center text-[0.95rem] text-brown-700/60 sm:px-5">
            The catalogue is being updated. Please call {mobile} to order.
          </p>
        ) : (
          <ul className="divide-y divide-maroon-900/10">
            {products.map((product) => {
              const quantity = picked[product.id];
              const active = quantity !== undefined;
              const marathi = productNameMr(product.name);
              return (
                <li
                  key={product.id}
                  className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-5"
                >
                  <span className="relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-maroon-900/12 bg-cream-100">
                    {product.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={product.imageUrl}
                        alt=""
                        className="size-full object-cover"
                        loading="lazy"
                        decoding="async"
                      />
                    ) : (
                      <ShoppingBasket className="size-5 text-gold-600/70" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[0.98rem] font-medium text-brown-900">
                      {product.name}
                    </p>
                    <p className="text-[0.85rem] text-brown-700/55">
                      {marathi ? `${marathi} · ` : ""}
                      {formatPricePerKg(product.pricePerKg)}
                    </p>
                  </div>

                  {active ? (
                    <div className="flex items-center gap-2">
                      <div className="flex min-h-10 items-center overflow-hidden rounded-md border border-gold-500/35 bg-cream-50">
                        <button
                          type="button"
                          onClick={() =>
                            setPicked((current) => {
                              const next = { ...current };
                              const value = Number(current[product.id] ?? 0);
                              const stepped = roundQuantity(value - 0.25);
                              if (stepped <= 0) {
                                delete next[product.id];
                              } else {
                                next[product.id] = String(stepped);
                              }
                              return next;
                            })
                          }
                          className="flex size-9 items-center justify-center text-brown-700 hover:bg-cream-100"
                          aria-label={`Reduce ${product.name} quantity`}
                        >
                          <Minus className="size-3.5" />
                        </button>
                        <input
                          type="number"
                          inputMode="decimal"
                          min="0.25"
                          max="10000"
                          step="0.25"
                          value={quantity}
                          onChange={(event) =>
                            setPicked((current) => ({
                              ...current,
                              [product.id]: event.target.value,
                            }))
                          }
                          className="h-10 w-[4.4rem] border-x border-maroon-900/10 bg-transparent px-1 text-center text-[0.95rem] font-medium tabular-nums text-brown-900 outline-none focus:bg-gold-50/60"
                          aria-label={`${product.name} quantity in kilograms`}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setPicked((current) => {
                              const next = { ...current };
                              const value = Number(current[product.id] ?? 0);
                              next[product.id] = String(roundQuantity(value + 0.25));
                              return next;
                            })
                          }
                          className="flex size-9 items-center justify-center text-brown-700 hover:bg-cream-100"
                          aria-label={`Increase ${product.name} quantity`}
                        >
                          <Plus className="size-3.5" />
                        </button>
                      </div>
                      <span className="w-8 text-right text-[0.82rem] text-brown-700/50">
                        kg
                      </span>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        setPicked((current) => ({
                          ...current,
                          [product.id]: "0.5",
                        }))
                      }
                    >
                      <Plus className="size-3.5" /> Add
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        <div className="flex items-center justify-between gap-3 border-t border-maroon-900/10 bg-cream-50/70 px-4 py-3 sm:px-5">
          <p className="text-[0.9rem] text-brown-700/60">
            {pickedCount === 0
              ? "No products chosen yet"
              : `${pickedCount} ${
                  pickedCount === 1 ? "product" : "products"
                } chosen`}
          </p>
          <p className="font-mono text-[0.9rem] text-brown-700/55">
            {pickedCount === 0
              ? "Approx. total appears as you add items"
              : `Approx. ${formatINR(
                  itemPayload.reduce((sum, item) => {
                    const product = products.find(
                      (candidate) => candidate.id === item.productId,
                    );
                    return sum + (product?.pricePerKg ?? 0) * item.quantityKg;
                  }, 0),
                )} at today's rates`}
          </p>
        </div>
      </section>

      <section className="paper-panel overflow-hidden">
        <div className="border-b border-maroon-900/10 px-4 py-3.5 sm:px-5">
          <p className="flex items-center gap-2 font-mono text-[0.82rem] font-medium text-gold-700">
            <span>03</span>
            <span className="h-px w-5 bg-gold-500/60" aria-hidden="true" />
            <span>Timing</span>
          </p>
          <h2 className="mt-1 font-display text-[1.3rem] font-medium leading-tight text-maroon-900">
            When do you need it?
          </h2>
        </div>
        <div className="grid gap-4 px-4 py-4 sm:grid-cols-2 sm:px-5">
          <Field
            label="Preferred delivery date"
            htmlFor="request-delivery-date"
            error={fieldErrors.deliveryDate}
            hint="Optional. The kitchen confirms the actual date on the call."
          >
            <Input
              id="request-delivery-date"
              name="deliveryDate"
              type="date"
              min={todayISO()}
              disabled={pending}
            />
          </Field>
          <Field
            label="Note for the kitchen"
            htmlFor="request-note"
            error={fieldErrors.note}
            className="sm:col-span-2"
          >
            <Textarea
              id="request-note"
              name="note"
              rows={3}
              maxLength={1000}
              placeholder="Less sugar, separate packing, festival order…"
              disabled={pending}
            />
          </Field>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-maroon-900/10 bg-cream-50/70 px-4 py-4 sm:px-5">
          <p className="max-w-sm text-[0.85rem] leading-relaxed text-brown-700/55">
            This sends a request, not a confirmed order. We call you before
            anything is prepared.
          </p>
          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={pending}
            disabled={products.length === 0}
          >
            <Send className="size-4" /> Send request
          </Button>
        </div>
      </section>

      <p className="text-center text-[0.85rem] text-brown-700/50">
        Prefer to talk? Call{" "}
        <a
          href={`tel:${mobile.replace(/[^\d+]/g, "")}`}
          className="font-medium text-maroon-800 underline underline-offset-4"
        >
          {mobile}
        </a>{" "}
        or WhatsApp{" "}
        <a
          href={`https://wa.me/${whatsapp.replace(/\D/g, "")}`}
          target="_blank"
          rel="noreferrer"
          className="font-medium text-maroon-800 underline underline-offset-4"
        >
          {whatsapp}
        </a>
        .
      </p>
    </form>
  );
}
