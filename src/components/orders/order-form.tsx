"use client";

import {
  useCallback,
  useMemo,
  useState,
  useTransition,
  type FormEvent,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Lock,
  Minus,
  Package,
  Plus,
  Save,
  ShoppingBasket,
  Trash2,
  Truck,
  UserRound,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { CustomerPicker, type CustomerDraft } from "@/components/orders/customer-picker";
import { QuickOrderNote } from "@/components/orders/quick-order-note";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge, PaymentBadge } from "@/components/ui/badge";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { calculateOrderTotals, lineAmount } from "@/lib/calculations";
import {
  ORDER_STATUSES,
  ORDER_STATUS_META,
  productNameMr,
} from "@/lib/constants";
import { todayISO } from "@/lib/dates";
import { saveOrderAction } from "@/lib/actions/orders";
import { markOrderRequestConvertedAction } from "@/lib/actions/operations";
import { type OrderNoteItem } from "@/lib/order-note";
import {
  cn,
  formatINR,
  formatKg,
  formatPricePerKg,
  roundCurrency,
  roundQuantity,
} from "@/lib/utils";
import type { CustomerWithStats, OrderStatus } from "@/types";

export type OrderProductOption = {
  id: string;
  name: string;
  pricePerKg: number;
  imageUrl: string | null;
  description: string | null;
  active: boolean;
};

export type OrderFormInitial = {
  id: string;
  orderNumber: string;
  customerId: string;
  customer: CustomerDraft;
  orderDate: string;
  deliveryDate: string;
  status: OrderStatus;
  discount: number;
  paidAmount: number;
  preparedBy: string;
  notes: string;
  items: {
    productId: string;
    productName: string;
    quantityKg: number;
    pricePerKg: number;
  }[];
};

type PaymentMode = "unpaid" | "partial" | "paid";

type DraftItem = {
  productId: string;
  productName: string;
  pricePerKg: number;
  quantity: string;
  imageUrl: string | null;
  lockedPrice: boolean;
};

const emptyCustomer: CustomerDraft = {
  name: "",
  mobile: "",
  whatsapp: "",
  address: "",
  notes: "",
};

function parseQuantity(value: string): number {
  if (!value.trim()) return Number.NaN;
  return Number(value);
}

function stepperValue(current: string, delta: number): string {
  const parsed = Number(current);
  if (!Number.isFinite(parsed) || parsed <= 0) return "0.25";
  const next = Math.max(0.001, roundQuantity(parsed + delta));
  return String(next);
}

function itemErrorKey(index: number) {
  return `items.${index}.quantityKg`;
}

export function OrderForm({
  products,
  initial,
  initialCustomer,
  defaultPreparedBy = "",
  seedItems,
  seedNotes,
  seedDeliveryDate,
  seedNotice,
  requestId,
}: {
  products: OrderProductOption[];
  initial?: OrderFormInitial;
  initialCustomer?: { id: string | null; values: CustomerDraft } | null;
  defaultPreparedBy?: string;
  seedItems?: { productId: string; quantityKg: number }[];
  seedNotes?: string;
  seedDeliveryDate?: string;
  seedNotice?: { label: string; detail: string; href?: string } | null;
  requestId?: string | null;
}) {
  const router = useRouter();
  const isEdit = Boolean(initial);
  const [pending, startTransition] = useTransition();

  const [customerMode, setCustomerMode] = useState<"existing" | "new">(
    initial?.customerId
      ? "existing"
      : initialCustomer
        ? initialCustomer.id
          ? "existing"
          : "new"
        : "existing",
  );
  const [customerId, setCustomerId] = useState<string | null>(
    initial?.customerId ?? initialCustomer?.id ?? null,
  );
  const [customer, setCustomer] = useState<CustomerDraft>(
    initial?.customer ?? initialCustomer?.values ?? emptyCustomer,
  );

  const [items, setItems] = useState<DraftItem[]>(() => {
    if (initial) {
      return initial.items.map((item) => ({
        productId: item.productId,
        productName: item.productName,
        pricePerKg: item.pricePerKg,
        quantity: String(roundQuantity(item.quantityKg)),
        imageUrl:
          products.find((product) => product.id === item.productId)
            ?.imageUrl ?? null,
        lockedPrice: true,
      }));
    }

    // Repeat orders and converted requests are seeded with today's catalogue
    // prices: only a saved order freezes a rate.
    const seeds: DraftItem[] = [];
    for (const seed of seedItems ?? []) {
      const product = products.find((candidate) => candidate.id === seed.productId);
      if (!product || !product.active) continue;
      if (seeds.some((item) => item.productId === product.id)) continue;
      seeds.push({
        productId: product.id,
        productName: product.name,
        pricePerKg: Number(product.pricePerKg),
        quantity: String(roundQuantity(seed.quantityKg)),
        imageUrl: product.imageUrl,
        lockedPrice: false,
      });
    }
    return seeds;
  });

  const [orderDate, setOrderDate] = useState(initial?.orderDate ?? todayISO());
  const [deliveryDate, setDeliveryDate] = useState(
    seedDeliveryDate || initial?.deliveryDate || todayISO(),
  );
  const [status, setStatus] = useState<OrderStatus>(initial?.status ?? "pending");
  const [preparedBy, setPreparedBy] = useState(
    initial?.preparedBy ?? defaultPreparedBy,
  );
  const [notes, setNotes] = useState(initial?.notes ?? seedNotes ?? "");

  const [discountInput, setDiscountInput] = useState(
    initial?.discount ? String(initial.discount) : "",
  );
  const [paidInput, setPaidInput] = useState(
    initial?.paidAmount ? String(initial.paidAmount) : "",
  );
  const [paymentMode, setPaymentMode] = useState<PaymentMode>(() => {
    if (!initial || initial.paidAmount <= 0) return "unpaid";
    const baseTotal = calculateOrderTotals(
      initial.items.map((item) => ({
        quantityKg: item.quantityKg,
        pricePerKg: item.pricePerKg,
      })),
      initial.discount,
      0,
    ).total;
    return initial.paidAmount >= baseTotal ? "paid" : "partial";
  });

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const lines = useMemo(
    () =>
      items.map((item) => ({
        quantityKg: parseQuantity(item.quantity),
        pricePerKg: item.pricePerKg,
      })),
    [items],
  );

  const discountValue = Number(discountInput || 0);
  const baseTotals = useMemo(
    () =>
      calculateOrderTotals(
        lines,
        Number.isFinite(discountValue) ? discountValue : 0,
        0,
      ),
    [lines, discountValue],
  );

  const effectivePaid =
    paymentMode === "unpaid"
      ? 0
      : paymentMode === "paid"
        ? baseTotals.total
        : Number(paidInput || 0);

  const totals = useMemo(
    () =>
      calculateOrderTotals(
        lines,
        Number.isFinite(discountValue) ? discountValue : 0,
        Number.isFinite(effectivePaid) ? effectivePaid : 0,
      ),
    [lines, discountValue, effectivePaid],
  );

  const addedProductIds = new Set(items.map((item) => item.productId));
  const itemProductIds = useMemo(
    () => items.map((item) => item.productId),
    [items],
  );
  const availableProducts = products.filter((product) => product.active);

  function clearFieldError(key: string) {
    setFieldErrors((current) => {
      if (!(key in current)) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  function changeCustomer(patch: Partial<CustomerDraft>) {
    setCustomer((current) => ({ ...current, ...patch }));
    Object.keys(patch).forEach((key) =>
      clearFieldError(`customer.${key}`),
    );
  }

  function selectCustomer(
    selected: CustomerWithStats,
    prefill: CustomerDraft,
  ) {
    setCustomerMode("existing");
    setCustomerId(selected.id);
    setCustomer(prefill);
    setFieldErrors((current) => {
      const next: Record<string, string> = {};
      for (const [key, value] of Object.entries(current)) {
        if (!key.startsWith("customer.")) next[key] = value;
      }
      return next;
    });
  }

  function clearCustomer() {
    setCustomerId(null);
    setCustomer(emptyCustomer);
  }

  function startNewCustomer(prefill: Partial<CustomerDraft>) {
    setCustomerMode("new");
    setCustomerId(null);
    setCustomer((current) => ({ ...emptyCustomer, ...current, ...prefill }));
    setFieldErrors((current) => {
      const next: Record<string, string> = {};
      for (const [key, value] of Object.entries(current)) {
        if (!key.startsWith("customer.")) next[key] = value;
      }
      return next;
    });
  }

  function addProduct(product: OrderProductOption) {
    if (addedProductIds.has(product.id)) return;
    setItems((current) => [
      ...current,
      {
        productId: product.id,
        productName: product.name,
        pricePerKg: Number(product.pricePerKg),
        quantity: "0.5",
        imageUrl: product.imageUrl,
        lockedPrice: false,
      },
    ]);
    setFieldErrors((current) => {
      const next = { ...current };
      delete next.items;
      for (const key of Object.keys(next)) {
        if (key.startsWith("items.")) delete next[key];
      }
      return next;
    });
  }

  function removeItem(productId: string) {
    setItems((current) =>
      current.filter((item) => item.productId !== productId),
    );
    setFieldErrors((current) => {
      const next = { ...current };
      for (const key of Object.keys(next)) {
        if (key.startsWith("items.")) delete next[key];
      }
      return next;
    });
  }

  function updateQuantity(productId: string, value: string) {
    setItems((current) =>
      current.map((item) =>
        item.productId === productId ? { ...item, quantity: value } : item,
      ),
    );
    const position = items.findIndex((item) => item.productId === productId);
    if (position >= 0) clearFieldError(itemErrorKey(position));
    clearFieldError("items");
  }

  const applyQuickNote = useCallback(
    (parsedItems: OrderNoteItem[]) => {
      if (parsedItems.length === 0) return;

      const parsedByProduct = new Map(
        parsedItems.map((item) => [item.product.id, item]),
      );
      const nextItems = items.map((item) => {
        const parsed = parsedByProduct.get(item.productId);
        return parsed
          ? { ...item, quantity: String(parsed.quantityKg) }
          : item;
      });

      const currentProductIds = new Set(
        items.map((item) => item.productId),
      );
      let added = 0;
      let updated = 0;

      for (const parsed of parsedItems) {
        if (currentProductIds.has(parsed.product.id)) {
          updated += 1;
          continue;
        }

        const product = products.find(
          (candidate) => candidate.id === parsed.product.id,
        );
        if (!product) continue;

        nextItems.push({
          productId: product.id,
          productName: product.name,
          pricePerKg: Number(product.pricePerKg),
          quantity: String(parsed.quantityKg),
          imageUrl: product.imageUrl,
          lockedPrice: false,
        });
        added += 1;
      }

      setItems(nextItems);
      setFieldErrors((current) => {
        const next = { ...current };
        delete next.items;
        for (const key of Object.keys(next)) {
          if (key.startsWith("items.")) delete next[key];
        }
        return next;
      });

      const countLabel = (count: number) =>
        `${count} ${count === 1 ? "item" : "items"}`;
      const summary = [
        added > 0 ? `${countLabel(added)} added` : null,
        updated > 0 ? `${countLabel(updated)} updated` : null,
      ]
        .filter(Boolean)
        .join(" · ");
      toast.success(
        summary
          ? `${summary} from the order note.`
          : "Order items updated from the note.",
      );

      window.setTimeout(() => {
        document
          .getElementById("faral-items")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    },
    [items, products],
  );

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const errors: Record<string, string> = {};

    if (customerMode === "existing" && !customerId) {
      errors["customer"] =
        "Select an existing client, or choose New client to add one.";
    }
    if (!customer.name.trim()) {
      errors["customer.name"] = "Client name is required.";
    }
    if (!customer.mobile.trim()) {
      errors["customer.mobile"] = "Mobile number is required.";
    } else if (!/^[0-9+\-()\s]{7,20}$/.test(customer.mobile.trim())) {
      errors["customer.mobile"] = "Enter a valid mobile number.";
    }
    if (items.length === 0) {
      errors["items"] = "Add at least one product to the order.";
    }
    items.forEach((item, index) => {
      const quantity = parseQuantity(item.quantity);
      if (!Number.isFinite(quantity) || quantity <= 0) {
        errors[itemErrorKey(index)] = "Enter a quantity greater than zero.";
      } else if (quantity > 10000) {
        errors[itemErrorKey(index)] = "Quantity is too large.";
      }
    });
    if (!orderDate) errors["order.orderDate"] = "Choose the order date.";
    if (!deliveryDate) {
      errors["order.deliveryDate"] = "Choose a delivery date.";
    }
    if (baseTotals.discountError && discountInput.trim() !== "") {
      errors["order.discount"] = baseTotals.discountError;
    }
    if (paymentMode === "partial") {
      if (!paidInput.trim() || Number(paidInput) <= 0) {
        errors["order.paidAmount"] = "Enter the amount received.";
      } else if (totals.paidError) {
        errors["order.paidAmount"] = totals.paidError;
      }
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFormError("Please check the highlighted fields and try again.");
      window.setTimeout(() => {
        document
          .getElementById("order-form-error")
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 40);
      return;
    }

    setFieldErrors({});
    setFormError(null);

    const payload = {
      customerId: customerMode === "existing" ? customerId : null,
      customer: {
        name: customer.name.trim(),
        mobile: customer.mobile.trim(),
        whatsapp: customer.whatsapp.trim(),
        address: customer.address.trim(),
        notes: customer.notes.trim(),
      },
      order: {
        orderDate,
        deliveryDate,
        status,
        discount: roundCurrency(Number(discountInput || 0)),
        paidAmount: totals.paidAmount,
        preparedBy: preparedBy.trim(),
        notes: notes.trim(),
      },
      items: items.map((item) => ({
        productId: item.productId,
        quantityKg: roundQuantity(parseQuantity(item.quantity)),
      })),
    };

    startTransition(async () => {
      try {
        const result = await saveOrderAction(initial?.id ?? null, payload);
        if (!result.ok) {
          setFormError(result.error ?? "Could not save the order.");
          setFieldErrors(result.fieldErrors ?? {});
          toast.error(result.error ?? "Could not save the order.");
          window.setTimeout(() => {
            document
              .getElementById("order-form-error")
              ?.scrollIntoView({ behavior: "smooth", block: "center" });
          }, 40);
          return;
        }

        if (requestId && result.orderId) {
          // The order is the source of truth from here; a failed inbox marker
          // must not hide a saved order.
          await markOrderRequestConvertedAction(requestId, result.orderId).catch(
            () => null,
          );
        }

        toast.success(
          result.message ??
            (isEdit ? "Order updated." : "Order created successfully."),
        );
        if (result.orderId) {
          router.push(`/orders/${result.orderId}`);
          router.refresh();
        }
      } catch {
        setFormError("Could not save the order. Please try again.");
        toast.error("Could not save the order. Please try again.");
      }
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="grid gap-4 pb-32 xl:grid-cols-[minmax(0,1fr)_22.5rem] xl:items-start xl:pb-0"
      aria-busy={pending}
      noValidate
    >
      <fieldset disabled={pending} className="min-w-0 space-y-4">
        {formError ? (
          <div
            id="order-form-error"
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <div>
              <p>{formError}</p>
              {Object.keys(fieldErrors).length > 0 ? (
                <p className="mt-1 text-xs font-normal text-red-700/80">
                  {Object.keys(fieldErrors).length} field
                  {Object.keys(fieldErrors).length === 1 ? "" : "s"} need
                  attention.
                </p>
              ) : null}
            </div>
          </div>
        ) : null}

        {!isEdit && seedNotice ? (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-gold-500/25 bg-gold-50/60 px-4 py-3 text-xs text-brown-700">
            <span className="rounded-[3px] border border-gold-600/50 px-1.5 py-0.5 font-bold uppercase tracking-[0.07em] text-gold-800">
              {seedNotice.label}
            </span>
            <span className="min-w-0 flex-1">{seedNotice.detail}</span>
            {seedNotice.href ? (
              <Link
                href={seedNotice.href}
                className="font-semibold text-maroon-800 underline underline-offset-4"
              >
                Open source
              </Link>
            ) : null}
          </div>
        ) : null}

        {isEdit ? (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-gold-500/25 bg-gold-50/60 px-4 py-3 text-xs text-brown-700">
            <Lock className="size-3.5 text-gold-700" />
            <span>
              Editing{" "}
              <span className="font-semibold text-maroon-900">
                {initial?.orderNumber}
              </span>
              . Product names and rates already saved on this order remain
              frozen. Newly added products use today&apos;s rate.
            </span>
          </div>
        ) : null}

        <Card>
          <CardHeader
            title="Client"
            description="Pick a returning client or add a new one. Their details are saved for future orders."
            icon={<UserRound className="size-4" />}
            action={
              customerMode === "existing" && customerId ? (
                <Badge className="border-emerald-200 bg-emerald-50 text-emerald-700">
                  Existing
                </Badge>
              ) : null
            }
          />
          <CardBody>
            <CustomerPicker
              mode={customerMode}
              selectedCustomerId={customerId}
              values={customer}
              onChange={changeCustomer}
              onSelectCustomer={selectCustomer}
              onClearCustomer={clearCustomer}
              onChangeMode={setCustomerMode}
              onStartNewCustomer={startNewCustomer}
              errors={fieldErrors}
              disabled={pending}
            />
          </CardBody>
        </Card>

        <QuickOrderNote
          products={products}
          addedProductIds={itemProductIds}
          onApply={applyQuickNote}
        />

        <Card id="faral-items" className="scroll-mt-20 lg:scroll-mt-6">
          <CardHeader
            title="Faral items"
            description="Tap a product to add it, then set the exact quantity in kilograms."
            icon={<ShoppingBasket className="size-4" />}
            action={
              <Badge className="border-gold-500/25 bg-cream-100 text-brown-700">
                {items.length} {items.length === 1 ? "item" : "items"} ·{" "}
                {formatKg(totals.totalKg)}
              </Badge>
            }
          />

          <CardBody className="space-y-5">
            {items.length === 0 ? (
              <div className="rounded-lg border border-dashed border-gold-500/35 bg-cream-50/70 px-4 py-7 text-center">
                <ShoppingBasket className="mx-auto size-7 text-gold-600/70" />
                <p className="mt-2 font-display text-base font-semibold text-maroon-900">
                  No items added yet
                </p>
                <p className="mt-0.5 text-xs text-brown-700/55">
                  Choose from the products below to begin this order.
                </p>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {items.map((item, index) => {
                  const quantity = parseQuantity(item.quantity);
                  const amount = lineAmount(
                    Number.isFinite(quantity) ? quantity : 0,
                    item.pricePerKg,
                  );
                  const quantityError = fieldErrors[itemErrorKey(index)];

                  return (
                    <li
                      key={item.productId}
                      className={cn(
                        "rounded-lg border bg-white/75 p-3 transition sm:p-3.5",
                        quantityError
                          ? "border-red-300 bg-red-50/40"
                          : "border-cream-300/80",
                      )}
                    >
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="relative flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-cream-300 bg-cream-100">
                          {item.imageUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={item.imageUrl}
                              alt=""
                              className="size-full object-cover"
                              loading="lazy"
                              decoding="async"
                            />
                          ) : (
                            <Package className="size-5 text-gold-600/60" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="font-display text-[0.98rem] font-semibold text-maroon-900">
                              {item.productName}
                            </p>
                            {item.lockedPrice ? (
                              <span className="inline-flex items-center gap-1 rounded-full border border-gold-500/30 bg-gold-50 px-1.5 py-0.5 text-[0.72rem] font-medium text-gold-800">
                                <Lock className="size-2.5" /> Saved rate
                              </span>
                            ) : null}
                          </div>
                          <p className="text-[0.88rem] text-brown-700/60">
                            {formatPricePerKg(item.pricePerKg)}
                            {item.lockedPrice
                              ? " · price locked on this order"
                              : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex min-h-10 items-center overflow-hidden rounded-lg border border-gold-500/35 bg-white">
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(
                                  item.productId,
                                  stepperValue(item.quantity, -0.25),
                                )
                              }
                              className="flex size-9 items-center justify-center text-brown-700 transition hover:bg-cream-100 disabled:opacity-40"
                              aria-label={`Reduce ${item.productName} quantity`}
                            >
                              <Minus className="size-3.5" />
                            </button>
                            <input
                              id={`quantity-${item.productId}`}
                              type="number"
                              inputMode="decimal"
                              min="0.001"
                              max="10000"
                              step="0.001"
                              value={item.quantity}
                              onChange={(event) =>
                                updateQuantity(
                                  item.productId,
                                  event.target.value,
                                )
                              }
                              className="h-10 w-[4.6rem] border-x border-cream-200 bg-transparent px-1 text-center text-sm font-semibold tabular-nums text-brown-900 outline-none focus:bg-gold-50/60"
                              aria-label={`${item.productName} quantity in kilograms`}
                              aria-invalid={Boolean(quantityError)}
                            />
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(
                                  item.productId,
                                  stepperValue(item.quantity, 0.25),
                                )
                              }
                              className="flex size-9 items-center justify-center text-brown-700 transition hover:bg-cream-100 disabled:opacity-40"
                              aria-label={`Increase ${item.productName} quantity`}
                            >
                              <Plus className="size-3.5" />
                            </button>
                          </div>
                          <span className="w-5 text-center text-[0.8rem] font-medium text-brown-700/45">
                            kg
                          </span>
                        </div>
                        <div className="flex min-w-[5.5rem] items-center justify-end gap-2">
                          <p className="font-mono text-base font-semibold tabular-nums text-maroon-900">
                            {formatINR(amount)}
                          </p>
                          <button
                            type="button"
                            onClick={() => removeItem(item.productId)}
                            className="flex size-8 items-center justify-center rounded-lg text-brown-700/50 transition hover:bg-red-50 hover:text-red-700"
                            aria-label={`Remove ${item.productName}`}
                            title="Remove item"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </div>
                      {quantityError ? (
                        <p className="mt-1.5 text-xs font-medium text-red-700">
                          {quantityError}
                        </p>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}

            {fieldErrors["items"] ? (
              <p className="text-xs font-medium text-red-700">
                {fieldErrors["items"]}
              </p>
            ) : null}

            <div className="rounded-lg border border-cream-200 bg-cream-100/50 p-3 sm:p-4">
              <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="text-[0.85rem] font-semibold text-brown-800">
                    Add a product
                  </p>
                  <p className="mt-0.5 text-[0.88rem] text-brown-700/45">
                    Each product can appear once. Quantities are editable in
                    decimals.
                  </p>
                </div>
              </div>

              {availableProducts.length === 0 ? (
                <div className="rounded-lg border border-dashed border-cream-300 bg-white/60 px-4 py-5 text-center">
                  <Package className="mx-auto size-5 text-gold-600/60" />
                  <p className="mt-1.5 text-xs text-brown-700/60">
                    No active products. Ask an admin to add products first.
                  </p>
                  <Link
                    href="/products"
                    className="mt-2 inline-block text-xs font-semibold text-maroon-700 underline underline-offset-2"
                  >
                    Open products
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 sm:grid-cols-3">
                  {availableProducts.map((product) => {
                    const added = addedProductIds.has(product.id);
                    return (
                      <button
                        key={product.id}
                        type="button"
                        onClick={() => addProduct(product)}
                        disabled={added || pending}
                        aria-pressed={added}
                        className={cn(
                          "group relative flex items-center gap-3 rounded-lg border p-2.5 text-left transition-colors",
                          added
                            ? "cursor-default border-emerald-300/70 bg-emerald-50/60"
                            : "border-cream-300 bg-white/85 hover:border-maroon-900/30 hover:bg-cream-50",
                        )}
                      >
                        <span className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-md border border-maroon-900/10 bg-cream-100">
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
                            <Package className="size-4 text-gold-600/60" />
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[0.95rem] font-medium leading-tight text-maroon-900">
                            {product.name}
                          </span>
                          {productNameMr(product.name) ? (
                            <span className="mt-0.5 block truncate text-[0.8rem] text-brown-700/60">
                              {productNameMr(product.name)}
                            </span>
                          ) : null}
                          <span className="mt-0.5 block font-mono text-[0.75rem] text-brown-700/60">
                            {formatPricePerKg(product.pricePerKg)}
                          </span>
                        </span>
                        <span
                          className={cn(
                            "flex size-6 shrink-0 items-center justify-center rounded-full border transition",
                            added
                              ? "border-emerald-500 bg-emerald-500 text-white"
                              : "border-gold-500/35 text-gold-700 group-hover:bg-gold-500 group-hover:text-maroon-950",
                          )}
                          aria-hidden="true"
                        >
                          {added ? (
                            <Check className="size-3" strokeWidth={3} />
                          ) : (
                            <Plus className="size-3.5" />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Order & delivery"
            description="Dates, kitchen status and who is preparing this order."
            icon={<Truck className="size-4" />}
          />
          <CardBody className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Order date"
              htmlFor="order-date"
              required
              error={fieldErrors["order.orderDate"]}
              hint="Used for daily, weekly and monthly reports."
            >
              <Input
                id="order-date"
                type="date"
                value={orderDate}
                max="2100-12-31"
                onChange={(event) => {
                  setOrderDate(event.target.value);
                  clearFieldError("order.orderDate");
                }}
                aria-invalid={Boolean(fieldErrors["order.orderDate"])}
              />
            </Field>
            <Field
              label="Delivery date"
              htmlFor="delivery-date"
              required
              error={fieldErrors["order.deliveryDate"]}
            >
              <Input
                id="delivery-date"
                type="date"
                value={deliveryDate}
                max="2100-12-31"
                onChange={(event) => {
                  setDeliveryDate(event.target.value);
                  clearFieldError("order.deliveryDate");
                }}
                aria-invalid={Boolean(fieldErrors["order.deliveryDate"])}
              />
            </Field>
            <Field
              label="Order status"
              htmlFor="order-status"
              error={fieldErrors["order.status"]}
            >
              <Select
                id="order-status"
                value={status}
                onChange={(event) =>
                  setStatus(event.target.value as OrderStatus)
                }
              >
                {ORDER_STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {ORDER_STATUS_META[value].label} —{" "}
                    {ORDER_STATUS_META[value].description}
                  </option>
                ))}
              </Select>
            </Field>
            <Field
              label="Prepared / supplied by"
              htmlFor="prepared-by"
              error={fieldErrors["order.preparedBy"]}
              hint="Appears on the printed order and receipt."
            >
              <Input
                id="prepared-by"
                value={preparedBy}
                onChange={(event) => {
                  setPreparedBy(event.target.value);
                  clearFieldError("order.preparedBy");
                }}
                placeholder="e.g. Jagruti Tai"
                maxLength={120}
                autoComplete="off"
              />
            </Field>
            <Field
              label="Order notes"
              htmlFor="order-notes"
              error={fieldErrors["order.notes"]}
              hint="Delivery instructions, packaging requests, gifting notes, etc."
              className="sm:col-span-2"
            >
              <Textarea
                id="order-notes"
                value={notes}
                onChange={(event) => {
                  setNotes(event.target.value);
                  clearFieldError("order.notes");
                }}
                placeholder="Optional notes for this order…"
                rows={3}
                maxLength={2000}
              />
            </Field>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            title="Payment"
            description="Record a discount or the amount received. The balance is calculated automatically."
            icon={<Wallet className="size-4" />}
            action={
              totals.total > 0 ? (
                <PaymentBadge status={totals.paymentStatus} />
              ) : null
            }
          />
          <CardBody className="space-y-4">
            <div
              role="group"
              aria-label="Payment collected"
              className="grid grid-cols-3 border-b border-maroon-900/15"
            >
              {(
                [
                  { value: "unpaid", label: "Unpaid" },
                  { value: "partial", label: "Part payment" },
                  { value: "paid", label: "Paid in full" },
                ] as const
              ).map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    setPaymentMode(option.value);
                    clearFieldError("order.paidAmount");
                  }}
                  aria-pressed={paymentMode === option.value}
                  className={cn(
                    "min-h-10 border-b-2 px-2 py-1.5 text-[0.85rem] font-medium transition-colors",
                    paymentMode === option.value
                      ? "border-maroon-800 text-maroon-900"
                      : "border-transparent text-brown-700/60 hover:text-brown-800",
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Discount"
                htmlFor="order-discount"
                error={fieldErrors["order.discount"]}
                hint="Optional. Cannot be more than the subtotal."
              >
                <div className="relative">
                  <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-brown-700/45">
                    ₹
                  </span>
                  <Input
                    id="order-discount"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="0.01"
                    value={discountInput}
                    onChange={(event) => {
                      setDiscountInput(event.target.value);
                      clearFieldError("order.discount");
                    }}
                    placeholder="0"
                    className="pl-8"
                    aria-invalid={Boolean(fieldErrors["order.discount"])}
                  />
                </div>
              </Field>

              {paymentMode === "partial" ? (
                <Field
                  label="Amount received"
                  htmlFor="order-paid"
                  error={fieldErrors["order.paidAmount"]}
                  hint={
                    totals.remainingAmount > 0
                      ? `${formatINR(totals.remainingAmount)} will remain due.`
                      : "This settles the order in full."
                  }
                >
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-brown-700/45">
                      ₹
                    </span>
                    <Input
                      id="order-paid"
                      type="number"
                      inputMode="decimal"
                      min="0"
                      step="0.01"
                      value={paidInput}
                      onChange={(event) => {
                        setPaidInput(event.target.value);
                        clearFieldError("order.paidAmount");
                      }}
                      placeholder="0"
                      className="pl-8"
                      aria-invalid={Boolean(fieldErrors["order.paidAmount"])}
                    />
                  </div>
                </Field>
              ) : (
                <div className="flex items-start gap-2 rounded-lg border border-cream-200 bg-cream-50/80 px-3 py-2.5 sm:mt-[1.7rem]">
                  <Wallet className="mt-0.5 size-3.5 shrink-0 text-gold-700" />
                  <p className="text-[0.88rem] leading-relaxed text-brown-700/60">
                    {paymentMode === "paid"
                      ? `${formatINR(totals.total)} will be recorded as collected.`
                      : "No payment will be recorded. The full balance stays due."}
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-1.5 rounded-lg border border-cream-200 bg-cream-50/70 px-3.5 py-3 text-sm xl:hidden">
              <SummaryLine label="Subtotal" value={formatINR(totals.subtotal)} />
              {totals.discount > 0 ? (
                <SummaryLine
                  label="Discount"
                  value={`− ${formatINR(totals.discount)}`}
                  tone="discount"
                />
              ) : null}
              <SummaryLine
                label="Order total"
                value={formatINR(totals.total)}
                strong
              />
              <SummaryLine label="Paid" value={formatINR(totals.paidAmount)} />
              <SummaryLine
                label="Balance due"
                value={formatINR(totals.remainingAmount)}
                tone={totals.remainingAmount > 0 ? "due" : "paid"}
                strong
              />
            </div>
          </CardBody>
        </Card>
      </fieldset>

      <aside className="hidden xl:sticky xl:top-6 xl:block">
        <div className="paper-panel rounded-[10px] p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-maroon-900">
              Order summary
            </h2>
            {totals.total > 0 ? (
              <PaymentBadge status={totals.paymentStatus} />
            ) : null}
          </div>
          {initial ? (
            <p className="mt-1 text-[0.88rem] font-semibold text-brown-700/50">
              {initial.orderNumber}
            </p>
          ) : (
            <p className="mt-1 text-[0.88rem] text-brown-700/50">
              New order · number generated on save
            </p>
          )}

          <div className="mt-4 rounded-lg border border-cream-200 bg-cream-50/80 px-3.5 py-3">
            <p className="truncate text-sm font-semibold text-maroon-900">
              {customer.name.trim() || "No client selected"}
            </p>
            <p className="mt-0.5 text-[0.88rem] text-brown-700/55">
              {customer.mobile.trim() || "Add a client to continue"}
              {items.length > 0 ? ` · ${formatKg(totals.totalKg)}` : ""}
            </p>
          </div>

          <dl className="mt-4 space-y-2 text-sm">
            <SummaryLine
              label={`Subtotal · ${items.length} ${items.length === 1 ? "item" : "items"}`}
              value={formatINR(totals.subtotal)}
            />
            {totals.discount > 0 ? (
              <SummaryLine
                label="Discount"
                value={`− ${formatINR(totals.discount)}`}
                tone="discount"
              />
            ) : null}
            <div className="my-2 h-px bg-gold-500/20" />
            <SummaryLine
              label="Order total"
              value={formatINR(totals.total)}
              strong
            />
            <SummaryLine label="Paid" value={formatINR(totals.paidAmount)} />
            <SummaryLine
              label="Balance due"
              value={formatINR(totals.remainingAmount)}
              tone={totals.remainingAmount > 0 ? "due" : "paid"}
              strong
            />
          </dl>

          {!fieldErrors["items"] && items.length > 0 ? (
            <div className="mt-4 rounded-lg bg-gold-50/60 px-3 py-2 text-[0.78rem] leading-relaxed text-brown-700/60">
              {isEdit
                ? "Saving updates this order. Existing item rates stay as originally recorded."
                : "The database confirms the final prices and totals when you save."}
            </div>
          ) : null}

          {formError ? (
            <p className="mt-3 text-[0.88rem] font-medium text-red-700">
              {formError}
            </p>
          ) : null}

          <div className="mt-4 space-y-2">
            <Button
              type="submit"
              size="lg"
              loading={pending}
              icon={<Save className="size-4" />}
              className="w-full"
            >
              {isEdit ? "Save changes" : "Save order"}
            </Button>
            <Link
              href={initial ? `/orders/${initial.id}` : "/orders"}
              className="flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg text-xs font-semibold text-brown-700/65 transition hover:bg-cream-100 hover:text-maroon-800"
            >
              <ArrowLeft className="size-3.5" />{" "}
              {isEdit ? "Back to order" : "Cancel"}
            </Link>
          </div>
        </div>
      </aside>

      <div className="fixed inset-x-0 bottom-[calc(4.8rem+env(safe-area-inset-bottom))] z-30 border-t border-gold-500/25 bg-cream-50 px-4 py-2.5 shadow-[0_-8px_30px_-18px_rgba(61,9,16,0.4)] lg:bottom-0 lg:left-[17rem] xl:hidden">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[0.78rem] font-semibold text-brown-700/50">
              {items.length} {items.length === 1 ? "item" : "items"} · Total
            </p>
            <div className="flex flex-wrap items-baseline gap-x-2">
              <p className="font-display text-lg font-semibold leading-tight text-maroon-900">
                {formatINR(totals.total)}
              </p>
              {totals.remainingAmount > 0 ? (
                <p className="text-[0.78rem] font-medium text-red-700">
                  {formatINR(totals.remainingAmount)} due
                </p>
              ) : totals.total > 0 ? (
                <p className="text-[0.78rem] font-medium text-emerald-700">
                  Paid
                </p>
              ) : null}
            </div>
          </div>
          <Button
            type="submit"
            loading={pending}
            icon={<Save className="size-4" />}
            className="shrink-0"
          >
            {isEdit ? "Save" : "Save order"}
          </Button>
        </div>
      </div>
    </form>
  );
}

function SummaryLine({
  label,
  value,
  strong = false,
  tone,
}: {
  label: string;
  value: string;
  strong?: boolean;
  tone?: "discount" | "due" | "paid";
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className={cn("text-brown-700/65", strong && "font-semibold")}>
        {label}
      </dt>
      <dd
        className={cn(
          "tabular-nums",
          strong ? "font-display text-base font-semibold" : "font-medium",
          tone === "discount" && "text-emerald-700",
          tone === "due" && "text-red-700",
          tone === "paid" && "text-emerald-700",
          !tone && "text-brown-900",
          strong && !tone && "text-maroon-900",
        )}
      >
        {value}
      </dd>
    </div>
  );
}

