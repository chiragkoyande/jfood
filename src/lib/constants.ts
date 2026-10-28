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

export const BRAND_MR = "जगृती फूड्स";

/**
 * Marathi names for the seeded Faral catalogue. Order items are snapshots and
 * customers may rename a product, so lookups are forgiving and fall back to
 * the recorded English name.
 */
export const PRODUCT_NAME_MR: Record<string, string> = {
  chakli: "चकली",
  "besan laddu": "बेसन लाडू",
  shankarpali: "शंकरपाळी",
  anarse: "अनारसे",
  karanji: "करंजी",
  "poha chivda": "पोहे चिवडा",
  "rava laddu": "रवा लाडू",
};

export function productNameMr(name: string): string | null {
  return PRODUCT_NAME_MR[name.trim().toLowerCase()] ?? null;
}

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
  daily_capacity_kg: 25,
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
    className: "border-amber-700/45 text-amber-900",
    dot: "bg-amber-600",
    description: "New order, awaiting confirmation",
  },
  confirmed: {
    label: "Confirmed",
    short: "Confirmed",
    className: "border-sky-700/45 text-sky-900",
    dot: "bg-sky-700",
    description: "Order confirmed with the customer",
  },
  preparing: {
    label: "Preparing",
    short: "Preparing",
    className: "border-orange-700/45 text-orange-900",
    dot: "bg-orange-600",
    description: "Being prepared in the kitchen",
  },
  ready: {
    label: "Ready",
    short: "Ready",
    className: "border-violet-700/45 text-violet-900",
    dot: "bg-violet-700",
    description: "Ready for pickup or delivery",
  },
  delivered: {
    label: "Delivered",
    short: "Delivered",
    className: "border-leaf-600/55 text-leaf-600",
    dot: "bg-leaf-500",
    description: "Completed and handed over",
  },
  cancelled: {
    label: "Cancelled",
    short: "Cancelled",
    className: "border-stone-500/45 text-stone-600",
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
    className: "border-red-700/45 text-red-900",
    dot: "bg-red-600",
  },
  partially_paid: {
    label: "Partially Paid",
    className: "border-amber-700/45 text-amber-900",
    dot: "bg-amber-600",
  },
  paid: {
    label: "Paid",
    className: "border-leaf-600/55 text-leaf-600",
    dot: "bg-leaf-500",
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
