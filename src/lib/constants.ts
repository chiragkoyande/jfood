import type {
  BusinessSettings,
  OrderStatus,
  PaymentStatus,
  RangeKey,
} from "@/types";

export const BRAND = {
  name: "Jagruti Foods",
  tagline: "Fresh & Pure · Homemade Taste",
  line: "Homemade Fresh, Crunchy & Tasty",
  mobile: "9860224208",
  whatsapp: "7391875898",
  address:
    "Sai Vishal Co. Soc., Room No. 03, Kattrap Vidyalaya Javal, Kattrap Village, Badlapur (E)",
} as const;

export const DEFAULT_SETTINGS: BusinessSettings = {
  id: 1,
  business_name: BRAND.name,
  tagline: BRAND.tagline,
  mobile: BRAND.mobile,
  whatsapp: BRAND.whatsapp,
  address: BRAND.address,
  logo_url: null,
  receipt_note:
    "Thank you for choosing Jagruti Foods. Homemade with love, made fresh for your celebration.",
  receipt_terms:
    "Please store in an airtight container. Best enjoyed fresh.",
  created_at: new Date(0).toISOString(),
  updated_at: new Date(0).toISOString(),
};

export const ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "delivered",
  "cancelled",
];

export const ACTIVE_ORDER_STATUSES: OrderStatus[] = [
  "pending",
  "confirmed",
  "preparing",
  "ready",
];

export const ORDER_STATUS_META: Record<
  OrderStatus,
  {
    label: string;
    short: string;
    className: string;
    dot: string;
    description: string;
  }
> = {
  pending: {
    label: "Pending",
    short: "Pending",
    className:
      "border-amber-300/70 bg-amber-50 text-amber-800",
    dot: "bg-amber-500",
    description: "New order, awaiting confirmation",
  },
  confirmed: {
    label: "Confirmed",
    short: "Confirmed",
    className:
      "border-sky-300/70 bg-sky-50 text-sky-800",
    dot: "bg-sky-500",
    description: "Order confirmed with the customer",
  },
  preparing: {
    label: "Preparing",
    short: "Preparing",
    className:
      "border-orange-300/70 bg-orange-50 text-orange-800",
    dot: "bg-orange-500",
    description: "Being prepared in the kitchen",
  },
  ready: {
    label: "Ready",
    short: "Ready",
    className:
      "border-violet-300/70 bg-violet-50 text-violet-800",
    dot: "bg-violet-500",
    description: "Ready for pickup or delivery",
  },
  delivered: {
    label: "Delivered",
    short: "Delivered",
    className:
      "border-emerald-300/70 bg-emerald-50 text-emerald-800",
    dot: "bg-emerald-600",
    description: "Completed and handed over",
  },
  cancelled: {
    label: "Cancelled",
    short: "Cancelled",
    className:
      "border-stone-300/70 bg-stone-100 text-stone-600",
    dot: "bg-stone-400",
    description: "Cancelled, not counted in sales",
  },
};

export const PAYMENT_STATUSES: PaymentStatus[] = [
  "unpaid",
  "partially_paid",
  "paid",
];

export const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { label: string; className: string; dot: string }
> = {
  unpaid: {
    label: "Unpaid",
    className: "border-red-300/70 bg-red-50 text-red-800",
    dot: "bg-red-500",
  },
  partially_paid: {
    label: "Partially Paid",
    className: "border-amber-300/70 bg-amber-50 text-amber-800",
    dot: "bg-amber-500",
  },
  paid: {
    label: "Paid",
    className: "border-emerald-300/70 bg-emerald-50 text-emerald-800",
    dot: "bg-emerald-600",
  },
};

export const RANGE_OPTIONS: { key: RangeKey; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "week", label: "This Week" },
  { key: "month", label: "This Month" },
  { key: "custom", label: "Custom" },
  { key: "all", label: "All Time" },
];

export const PAGE_SIZE = 20;

export const QUICK_QUANTITIES = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2];

export const ORDER_NOTE_MAX = 2000;
export const CUSTOMER_NOTE_MAX = 1000;
