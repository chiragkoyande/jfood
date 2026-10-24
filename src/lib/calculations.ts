import { roundCurrency, roundQuantity } from "@/lib/utils";
import type { PaymentStatus } from "@/types";

export type CalculableLine = {
  quantityKg: number;
  pricePerKg: number;
};

export type OrderTotals = {
  totalKg: number;
  subtotal: number;
  discount: number;
  total: number;
  paidAmount: number;
  remainingAmount: number;
  paymentStatus: PaymentStatus;
  discountError: string | null;
  paidError: string | null;
};

export function lineAmount(quantityKg: number, pricePerKg: number): number {
  const quantity = Number.isFinite(quantityKg) ? quantityKg : 0;
  const price = Number.isFinite(pricePerKg) ? pricePerKg : 0;
  if (quantity <= 0 || price < 0) return 0;
  return roundCurrency(quantity * price);
}

export function paymentStatusForAmounts(
  total: number,
  paidAmount: number,
): PaymentStatus {
  if (total <= 0) return "paid";
  if (paidAmount <= 0) return "unpaid";
  if (paidAmount >= total) return "paid";
  return "partially_paid";
}

/**
 * The single calculation path used by the live order form, the order detail
 * totals and validation. The database independently recomputes the canonical
 * totals from item quantities and snapshotted prices.
 */
export function calculateOrderTotals(
  lines: CalculableLine[],
  rawDiscount: number,
  rawPaid: number,
): OrderTotals {
  const subtotal = roundCurrency(
    lines.reduce(
      (sum, line) => sum + lineAmount(line.quantityKg, line.pricePerKg),
      0,
    ),
  );
  const totalKg = roundQuantity(
    lines.reduce(
      (sum, line) =>
        sum + (Number.isFinite(line.quantityKg) && line.quantityKg > 0
          ? line.quantityKg
          : 0),
      0,
    ),
  );

  const discount = Number.isFinite(rawDiscount) ? rawDiscount : 0;
  const paidAmount = Number.isFinite(rawPaid) ? rawPaid : 0;
  const discountError =
    discount < 0
      ? "Discount cannot be negative."
      : discount > subtotal
        ? "Discount cannot be more than the subtotal."
        : null;
  const effectiveDiscount = Math.min(Math.max(discount, 0), subtotal);
  const total = roundCurrency(subtotal - effectiveDiscount);
  const paidError =
    paidAmount < 0
      ? "Paid amount cannot be negative."
      : paidAmount > total
        ? "Paid amount cannot be more than the order total."
        : null;
  const effectivePaid = Math.min(Math.max(paidAmount, 0), total);
  const remainingAmount = roundCurrency(total - effectivePaid);

  return {
    totalKg,
    subtotal,
    discount: effectiveDiscount,
    total,
    paidAmount: effectivePaid,
    remainingAmount,
    paymentStatus: paymentStatusForAmounts(total, effectivePaid),
    discountError,
    paidError,
  };
}
