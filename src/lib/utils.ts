import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const numberFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 3,
});

const integerFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
});

export function formatINR(value: number | string | null | undefined): string {
  const numeric = Number(value ?? 0);
  return inrFormatter.format(Number.isFinite(numeric) ? numeric : 0);
}

export function formatNumber(value: number | string | null | undefined): string {
  const numeric = Number(value ?? 0);
  return numberFormatter.format(Number.isFinite(numeric) ? numeric : 0);
}

export function formatInteger(value: number | string | null | undefined): string {
  const numeric = Number(value ?? 0);
  return integerFormatter.format(Number.isFinite(numeric) ? numeric : 0);
}

export function formatKg(value: number | string | null | undefined): string {
  return `${formatNumber(value)} kg`;
}

export function formatKgGm(value: number | string | null | undefined): string {
  const numeric = Number(value ?? 0);
  if (!Number.isFinite(numeric) || numeric <= 0) return "0 gm";

  const totalGrams = Math.round(numeric * 1000);
  const kilograms = Math.floor(totalGrams / 1000);
  const grams = totalGrams % 1000;

  if (kilograms === 0) return `${formatNumber(grams)} gm`;
  if (grams === 0) return `${formatNumber(kilograms)} kg`;
  return `${formatNumber(kilograms)} kg ${formatNumber(grams)} gm`;
}

export function formatPricePerKg(value: number | string): string {
  return `${formatINR(value)}/kg`;
}

export function roundCurrency(value: number): number {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

export function roundQuantity(value: number): number {
  return Math.round((Number(value) + Number.EPSILON) * 1000) / 1000;
}

export function truncate(value: string, length = 42): string {
  if (value.length <= length) return value;
  return `${value.slice(0, length - 1).trimEnd()}…`;
}

export function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function canonicalPhone(phone: string): string {
  const trimmed = phone.trim();
  const digits = trimmed.replace(/\D/g, "");
  if (trimmed.startsWith("+")) return `+${digits}`;
  return digits;
}

export function displayPhone(phone: string | null | undefined): string {
  const digits = (phone ?? "").replace(/\D/g, "");
  if (digits.length === 10) {
    return `${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  if (digits.length === 12 && digits.startsWith("91")) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }
  return phone ?? "";
}

export function normalisePhone(phone: string | null | undefined): string {
  const digits = (phone ?? "").replace(/\D/g, "");
  if (digits.length === 10) return `91${digits}`;
  if (digits.startsWith("91") && digits.length === 12) return digits;
  return digits;
}

export function telHref(phone: string | null | undefined): string {
  return `tel:${(phone ?? "").replace(/[^\d+]/g, "")}`;
}

export function whatsappHref(
  phone: string | null | undefined,
  message?: string,
): string {
  const number = normalisePhone(phone);
  const query = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${number}${query}`;
}

export function whatsappOrderMessage({
  businessName,
  customerName,
  orderNumber,
  total,
}: {
  businessName: string;
  customerName: string;
  orderNumber: string;
  total: string;
}): string {
  return `Namaste ${customerName}, this is ${businessName}. Your order ${orderNumber} for ${total} has been noted. We will share updates as it gets prepared. Thank you!`;
}
