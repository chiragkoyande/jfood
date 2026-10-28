import { z } from "zod";
import { isValidDateString } from "@/lib/dates";
import { ORDER_NOTE_MAX, CUSTOMER_NOTE_MAX } from "@/lib/constants";

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Must be ${max} characters or fewer.`)
    .optional()
    .nullable()
    .transform((value) => (value && value.length > 0 ? value : null));

const phone = z
  .string()
  .trim()
  .min(7, "Enter a valid phone number.")
  .max(20, "Enter a valid phone number.")
  .regex(/^[0-9+\-()\s]+$/, "Enter a valid phone number.");

const dateString = z
  .string()
  .trim()
  .refine(isValidDateString, "Choose a valid date.");

export const orderItemSchema = z.object({
  productId: z.string().uuid("Choose a product."),
  quantityKg: z
    .number({ message: "Enter a quantity." })
    .positive("Quantity must be greater than zero.")
    .max(10000, "Quantity is too large."),
});

export const orderInputSchema = z
  .object({
    customerId: z.string().uuid().nullable().optional(),
    customer: z.object({
      name: z
        .string()
        .trim()
        .min(1, "Customer name is required.")
        .max(120, "Customer name is too long."),
      mobile: phone,
      whatsapp: optionalText(20),
      address: optionalText(500),
      notes: optionalText(CUSTOMER_NOTE_MAX),
    }),
    order: z.object({
      orderDate: dateString,
      deliveryDate: dateString,
      status: z.enum([
        "pending",
        "confirmed",
        "preparing",
        "ready",
        "delivered",
        "cancelled",
      ]),
      discount: z
        .number({ message: "Enter a valid discount." })
        .min(0, "Discount cannot be negative.")
        .max(10_000_000, "Discount is too large."),
      paidAmount: z
        .number({ message: "Enter a valid paid amount." })
        .min(0, "Paid amount cannot be negative.")
        .max(10_000_000, "Paid amount is too large."),
      preparedBy: optionalText(120),
      notes: optionalText(ORDER_NOTE_MAX),
    }),
    items: z
      .array(orderItemSchema)
      .min(1, "Add at least one product to the order.")
      .max(50, "An order cannot contain more than 50 items.")
      .refine(
        (items) =>
          new Set(items.map((item) => item.productId)).size === items.length,
        "The same product cannot appear twice in one order.",
      ),
  });

export type OrderInput = z.infer<typeof orderInputSchema>;

export const customerInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Customer name is required.")
    .max(120, "Customer name is too long."),
  mobile: phone,
  whatsapp: optionalText(20),
  address: optionalText(500),
  notes: optionalText(CUSTOMER_NOTE_MAX),
});

export type CustomerInput = z.infer<typeof customerInputSchema>;

export const productInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Product name is required.")
    .max(100, "Product name is too long."),
  pricePerKg: z
    .number({ message: "Enter a valid price." })
    .min(0, "Price cannot be negative.")
    .max(10_000_000, "Price is too large."),
  description: optionalText(1000),
  active: z.boolean().default(true),
});

export type ProductInput = z.infer<typeof productInputSchema>;

export const settingsInputSchema = z.object({
  businessName: z
    .string()
    .trim()
    .min(1, "Business name is required.")
    .max(120),
  tagline: z.string().trim().min(1, "Tagline is required.").max(200),
  mobile: phone,
  whatsapp: phone,
  address: z.string().trim().min(1, "Business address is required.").max(600),
  receiptNote: z.string().trim().max(1000),
  receiptTerms: z.string().trim().max(1000),
  dailyCapacityKg: z
    .number({ message: "Enter a daily capacity." })
    .min(0, "Capacity cannot be negative.")
    .max(100000, "Capacity is too large."),
});

export type SettingsInput = z.infer<typeof settingsInputSchema>;

export const statusUpdateSchema = z.object({
  orderId: z.string().uuid(),
  status: z.enum([
    "pending",
    "confirmed",
    "preparing",
    "ready",
    "delivered",
    "cancelled",
  ]),
});

export const paymentUpdateSchema = z.object({
  orderId: z.string().uuid(),
  paidAmount: z.number().min(0, "Paid amount cannot be negative."),
  discount: z.number().min(0, "Discount cannot be negative."),
});

export const teamMemberSchema = z.object({
  fullName: z.string().trim().min(1, "Full name is required.").max(120),
  email: z.string().trim().email("Enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(72, "Password must be 72 characters or fewer."),
  role: z.enum(["admin", "staff"]),
});

export const festivalCutoffSchema = z
  .object({
    title: z.string().trim().min(1, "Give the cut-off a name.").max(120),
    orderBy: dateString,
    deliveryFrom: dateString,
    deliveryTo: dateString,
    note: optionalText(500),
  })
  .refine((value) => value.deliveryTo >= value.deliveryFrom, {
    message: "The delivery window must end on or after it starts.",
    path: ["deliveryTo"],
  })
  .refine((value) => value.orderBy <= value.deliveryFrom, {
    message: "The order-by date must be before the delivery window.",
    path: ["orderBy"],
  });

export type FestivalCutoffInput = z.infer<typeof festivalCutoffSchema>;

export const orderRequestItemSchema = z.object({
  productId: z.string().uuid(),
  quantityKg: z.number().positive().max(10000),
});

export const orderRequestSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Your name is required.")
    .max(120, "Name is too long."),
  mobile: phone,
  whatsapp: optionalText(20),
  address: optionalText(500),
  deliveryDate: z
    .string()
    .trim()
    .refine((value) => !value || isValidDateString(value), "Choose a valid date.")
    .optional()
    .nullable(),
  note: optionalText(1000),
  items: z
    .array(orderRequestItemSchema)
    .min(1, "Choose at least one product.")
    .max(50, "Choose 50 products or fewer."),
});

export type OrderRequestInput = z.infer<typeof orderRequestSchema>;

export function flattenZodIssues(
  issues: z.ZodIssue[],
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path.length ? issue.path.join(".") : "form";
    if (!errors[key]) errors[key] = issue.message;
  }
  return errors;
}
