"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, MessageCircle, Pencil, Phone, Plus, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { saveCustomerAction } from "@/lib/actions/customers";

export type EditableCustomer = {
  id: string;
  name: string;
  mobile: string;
  whatsapp: string | null;
  address: string | null;
  notes: string | null;
};

export function CustomerFormDialog({
  customer,
  label,
  size = "md",
  variant = "primary",
  className,
}: {
  customer?: EditableCustomer;
  label?: string;
  size?: "sm" | "md" | "lg";
  variant?: "primary" | "secondary" | "outline" | "ghost" | "gold" | "danger" | "subtle";
  className?: string;
}) {
  const router = useRouter();
  const isEdit = Boolean(customer);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(customer?.name ?? "");
  const [mobile, setMobile] = useState(customer?.mobile ?? "");
  const [whatsapp, setWhatsapp] = useState(customer?.whatsapp ?? "");
  const [address, setAddress] = useState(customer?.address ?? "");
  const [notes, setNotes] = useState(customer?.notes ?? "");
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!open) return;
    setName(customer?.name ?? "");
    setMobile(customer?.mobile ?? "");
    setWhatsapp(customer?.whatsapp ?? "");
    setAddress(customer?.address ?? "");
    setNotes(customer?.notes ?? "");
    setFormError(null);
    setFieldErrors({});
  }, [open, customer]);

  function clearError(key: string) {
    setFieldErrors((current) => {
      if (!(key in current)) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  function handleSave() {
    const errors: Record<string, string> = {};
    if (!name.trim()) errors.name = "Customer name is required.";
    if (!mobile.trim()) errors.mobile = "Mobile number is required.";
    else if (!/^[0-9+\-()\s]{7,20}$/.test(mobile.trim())) {
      errors.mobile = "Enter a valid mobile number.";
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFormError(null);
    setFieldErrors({});

    startTransition(async () => {
      const result = await saveCustomerAction(customer?.id ?? null, {
        name: name.trim(),
        mobile: mobile.trim(),
        whatsapp: whatsapp.trim(),
        address: address.trim(),
        notes: notes.trim(),
      });

      if (!result.ok) {
        setFormError(result.error ?? "Could not save the customer.");
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }

      toast.success(result.message ?? "Customer saved.");
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <>
      <Button
        type="button"
        size={size}
        variant={variant}
        className={className}
        icon={
          isEdit ? (
            <Pencil className="size-3.5" />
          ) : (
            <Plus className="size-4" />
          )
        }
        onClick={() => setOpen(true)}
      >
        {label ?? (isEdit ? "Edit customer" : "Add customer")}
      </Button>

      <Modal
        open={open}
        onClose={() => {
          if (!pending) setOpen(false);
        }}
        title={isEdit ? "Edit customer" : "Add a customer"}
        description={
          isEdit
            ? "Update this client's saved contact details. Past orders keep their own records."
            : "Save a client once and reuse their details on every order."
        }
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
              icon={<UserRound className="size-4" />}
            >
              {isEdit ? "Save changes" : "Save customer"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {formError ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm font-medium text-red-800"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              {formError}
            </div>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              label="Full name"
              htmlFor="customer-name"
              required
              error={fieldErrors.name}
              className="sm:col-span-2"
            >
              <Input
                id="customer-name"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  clearError("name");
                }}
                placeholder="e.g. Sunita Kulkarni"
                autoComplete="name"
                disabled={pending}
              />
            </Field>

            <Field
              label="Mobile number"
              htmlFor="customer-phone"
              required
              error={fieldErrors.mobile}
            >
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-brown-700/40" />
                <Input
                  id="customer-phone"
                  type="tel"
                  inputMode="tel"
                  value={mobile}
                  onChange={(event) => {
                    setMobile(event.target.value);
                    clearError("mobile");
                  }}
                  placeholder="98602 24208"
                  autoComplete="tel"
                  disabled={pending}
                  className="pl-9"
                />
              </div>
            </Field>

            <Field
              label="WhatsApp number"
              htmlFor="customer-whatsapp"
              error={fieldErrors.whatsapp}
              hint={
                <button
                  type="button"
                  onClick={() => setWhatsapp(mobile)}
                  className="font-semibold text-maroon-700 hover:underline"
                  disabled={pending}
                >
                  Same as mobile
                </button>
              }
            >
              <div className="relative">
                <MessageCircle className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-brown-700/40" />
                <Input
                  id="customer-whatsapp"
                  type="tel"
                  inputMode="tel"
                  value={whatsapp}
                  onChange={(event) => {
                    setWhatsapp(event.target.value);
                    clearError("whatsapp");
                  }}
                  placeholder="Optional"
                  disabled={pending}
                  className="pl-9"
                />
              </div>
            </Field>

            <Field
              label="Delivery address"
              htmlFor="customer-address"
              error={fieldErrors.address}
              className="sm:col-span-2"
            >
              <Textarea
                id="customer-address"
                value={address}
                onChange={(event) => {
                  setAddress(event.target.value);
                  clearError("address");
                }}
                placeholder="Flat / building, street, area, landmark…"
                rows={2}
                disabled={pending}
              />
            </Field>

            <Field
              label="Notes"
              htmlFor="customer-notes"
              error={fieldErrors.notes}
              hint="Preferences and delivery instructions for future orders."
              className="sm:col-span-2"
            >
              <Textarea
                id="customer-notes"
                value={notes}
                onChange={(event) => {
                  setNotes(event.target.value);
                  clearError("notes");
                }}
                placeholder="e.g. prefers less sweet, call before delivery…"
                rows={2}
                disabled={pending}
              />
            </Field>
          </div>
        </div>
      </Modal>
    </>
  );
}
