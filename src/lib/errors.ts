export type FriendlyErrorInput = {
  message?: string;
  code?: string;
  details?: string;
  hint?: string;
};

export function friendlyDbError(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (!error) return fallback;

  const record =
    typeof error === "object" && error !== null
      ? (error as FriendlyErrorInput)
      : null;
  const message =
    record?.message ?? (error instanceof Error ? error.message : String(error));
  const lower = message.toLowerCase();
  const code = record?.code;

  if (code === "42501" || lower.includes("row-level security")) {
    return "You do not have permission to do that.";
  }

  if (lower.includes("customers_mobile_unique") || lower.includes("duplicate key")) {
    return "A customer with this mobile number already exists. Search for the existing customer instead.";
  }

  if (lower.includes("products_name_unique")) {
    return "A product with this name already exists.";
  }

  if (lower.includes("quantity must be greater than zero")) {
    return "Quantity must be greater than zero.";
  }

  if (lower.includes("discount cannot be greater")) {
    return "Discount cannot be more than the subtotal.";
  }

  if (lower.includes("paid amount cannot exceed")) {
    return "Paid amount cannot be more than the order total.";
  }

  if (lower.includes("inactive")) {
    return message;
  }

  if (lower.includes("customer name is required")) {
    return "Customer name is required.";
  }

  if (lower.includes("customer mobile number is required")) {
    return "Customer mobile number is required.";
  }

  if (lower.includes("delivery date is required")) {
    return "Delivery date is required.";
  }

  if (lower.includes("jwt") || lower.includes("auth session")) {
    return "Your session has expired. Please sign in again.";
  }

  // Postgres exception messages from our guarded functions are safe to surface.
  if (/^(product|order|customer|quantity|discount|paid|an order|the same|add at least)/i.test(message)) {
    return message;
  }

  return fallback;
}

export function logServerError(context: string, error: unknown) {
  if (process.env.NODE_ENV !== "production") {
    console.error(`[${context}]`, error);
  }
}
