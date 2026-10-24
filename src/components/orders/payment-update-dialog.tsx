"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CircleAlert, IndianRupee, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { PaymentBadge } from "@/components/ui/badge";
import { updateOrderPaymentAction } from "@/lib/actions/orders";
import {
  formatINR,
  roundCurrency,
} from "@/lib/utils";
import { paymentStatusForAmounts } from "@/lib/calculations";

export function PaymentUpdateDialog({
  orderId,
  orderNumber,
  subtotal,
  discount,
  paidAmount,
}: {
  orderId: string;
  orderNumber: string;
  subtotal: number;
  discount: number;
  paidAmount: number;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [discountInput, setDiscountInput] = useState(String(discount));
  const [paidInput, setPaidInput] = useState(String(paidAmount));
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!open) return;
    setDiscountInput(discount ? String(discount) : "");
    setPaidInput(paidAmount ? String(paidAmount) : "");
    setError(null);
    setFieldErrors({});
  }, [open, discount, paidAmount]);

  const preview = useMemo(() => {
    const discountValue = Number(discountInput || 0);
    const paidValue = Number(paidInput || 0);
    const safeDiscount = Number.isFinite(discountValue)
      ? Math.max(0, discountValue)
      : 0;
    const safePaid = Number.isFinite(paidValue)
      ? Math.max(0, paidValue)
      : 0;
    const total = roundCurrency(Math.max(0, subtotal - safeDiscount));
    return {
      total,
      remaining: roundCurrency(Math.max(0, total - safePaid)),
      paymentStatus: paymentStatusForAmounts(total, Math.min(safePaid, total)),
    };
  }, [subtotal, discountInput, paidInput]);

  function handleSave() {
    const discountValue = Number(discountInput || 0);
    const paidValue = Number(paidInput || 0);
    const errors: Record<string, string> = {};

    if (!Number.isFinite(discountValue) || discountValue < 0) {
      errors.discount = "Enter a valid discount.";
    } else if (discountValue > subtotal) {
      errors.discount = "Discount cannot be more than the subtotal.";
    }

    if (!Number.isFinite(paidValue) || paidValue < 0) {
      errors.paidAmount = "Enter a valid amount.";
    } else if (paidValue > subtotal - Math.max(0, discountValue)) {
      errors.paidAmount = "Amount cannot be more than the order total.";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setError(null);

    startTransition(async () => {
      const result = await updateOrderPaymentAction({
        orderId,
        discount: roundCurrency(discountValue),
        paidAmount: roundCurrency(paidValue),
      });

      if (!result.ok) {
        setError(result.error ?? "Could not update the payment.");
        return;
      }

      toast.success(result.message ?? "Payment details updated.");
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        icon={<Wallet className="size-3.5" />}
        onClick={() => setOpen(true)}
      >
        Update payment
      </Button>

      <Modal
        open={open}
        onClose={() => {
          if (!pending) setOpen(false);
        }}
        title="Update payment"
        description={`Order ${orderNumber} · subtotal ${formatINR(subtotal)}`}
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              loading={pending}
              onClick={handleSave}
              icon={<Wallet className="size-4" />}
            >
              Save payment
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {error ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm font-medium text-red-800"
            >
              <CircleAlert className="mt-0.5 size-4 shrink-0" />
              {error}
            </div>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              label="Discount"
              htmlFor="payment-discount"
              error={fieldErrors.discount}
              hint="Cannot exceed the subtotal."
            >
              <div className="relative">
                <IndianRupee className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-brown-700/40" />
                <Input
                  id="payment-discount"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  value={discountInput}
                  onChange={(event) => {
                    setDiscountInput(event.target.value);
                    setFieldErrors((current) => {
                      const next = { ...current };
                      delete next.discount;
                      return next;
                    });
                  }}
                  placeholder="0"
                  disabled={pending}
                  className="pl-9"
                />
              </div>
            </Field>

            <Field
              label="Amount received"
              htmlFor="payment-paid"
              error={fieldErrors.paidAmount}
              hint="Total collected against this order."
            >
              <div className="relative">
                <IndianRupee className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-brown-700/40" />
                <Input
                  id="payment-paid"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  value={paidInput}
                  onChange={(event) => {
                    setPaidInput(event.target.value);
                    setFieldErrors((current) => {
                      const next = { ...current };
                      delete next.paidAmount;
                      return next;
                    });
                  }}
                  placeholder="0"
                  disabled={pending}
                  className="pl-9"
                />
              </div>
            </Field>
          </div>

          <div className="rounded-xl border border-cream-200 bg-cream-50/80 px-4 py-3">
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-brown-700/65">Order total</span>
              <span className="font-semibold tabular-nums text-maroon-900">
                {formatINR(preview.total)}
              </span>
            </div>
            <div className="mt-1.5 flex items-center justify-between gap-3 text-sm">
              <span className="text-brown-700/65">Balance after this</span>
              <span
                className={`font-display text-base font-semibold tabular-nums ${
                  preview.remaining > 0 ? "text-red-700" : "text-emerald-700"
                }`}
              >
                {formatINR(preview.remaining)}
              </span>
            </div>
            <div className="mt-2.5 flex items-center justify-between gap-3">
              <PaymentBadge status={preview.paymentStatus} />
              <button
                type="button"
                onClick={() =>
                  setPaidInput(
                    String(
                      roundCurrency(
                        Math.max(
                          0,
                          subtotal - Math.max(0, Number(discountInput || 0)),
                        ),
                      ),
                    ),
                  )
                }
                className="text-[0.66rem] font-semibold text-maroon-700 underline decoration-gold-400 underline-offset-2 hover:text-maroon-900"
                disabled={pending}
              >
                Mark balance as paid
              </button>
            </div>
          </div>

          <p className="text-[0.68rem] leading-relaxed text-brown-700/45">
            Payment status is recalculated from the saved total and amount
            received. It cannot be set manually.
          </p>
        </div>
      </Modal>
    </>
  );
}
