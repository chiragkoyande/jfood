"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  useTransition,
} from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Building2,
  ImagePlus,
  Save,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { saveSettingsAction } from "@/lib/actions/settings";
import type { BusinessSettings } from "@/types";

export function BusinessSettingsForm({
  settings,
  logoUrl,
}: {
  settings: BusinessSettings;
  logoUrl: string | null;
}) {
  const router = useRouter();
  const fileInputId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const objectUrlRef = useRef<string | null>(null);

  const [businessName, setBusinessName] = useState(settings.business_name);
  const [tagline, setTagline] = useState(settings.tagline);
  const [mobile, setMobile] = useState(settings.mobile);
  const [whatsapp, setWhatsapp] = useState(settings.whatsapp);
  const [address, setAddress] = useState(settings.address);
  const [receiptNote, setReceiptNote] = useState(settings.receipt_note);
  const [receiptTerms, setReceiptTerms] = useState(settings.receipt_terms);
  const [dailyCapacity, setDailyCapacity] = useState(
    String(settings.daily_capacity_kg ?? 25),
  );
  const [existingLogo, setExistingLogo] = useState<string | null>(logoUrl);
  const [preview, setPreview] = useState<string | null>(logoUrl);
  const [removeLogo, setRemoveLogo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    };
  }, []);

  function clearLogo() {
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setPreview(null);
    setRemoveLogo(Boolean(existingLogo));
  }

  function handleFile(file: File | null) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp", "image/svg+xml"].includes(file.type)) {
      setFieldErrors((current) => ({
        ...current,
        logo: "Use a JPG, PNG, WEBP or SVG logo.",
      }));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFieldErrors((current) => ({
        ...current,
        logo: "Logo must be 5 MB or smaller.",
      }));
      return;
    }

    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    objectUrlRef.current = URL.createObjectURL(file);
    setPreview(objectUrlRef.current);
    setRemoveLogo(false);
    setFieldErrors((current) => {
      const next = { ...current };
      delete next.logo;
      return next;
    });
  }

  function handleSave() {
    const errors: Record<string, string> = {};
    if (!businessName.trim()) errors.businessName = "Business name is required.";
    if (!tagline.trim()) errors.tagline = "Tagline is required.";
    if (!mobile.trim()) errors.mobile = "Mobile number is required.";
    if (!whatsapp.trim()) errors.whatsapp = "WhatsApp number is required.";
    if (!address.trim()) errors.address = "Business address is required.";
    const capacity = Number(dailyCapacity);
    if (!Number.isFinite(capacity) || capacity < 0) {
      errors.dailyCapacityKg = "Enter a capacity of zero or more.";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setError("Please check the highlighted fields.");
      return;
    }

    setError(null);
    setFieldErrors({});

    const formData = new FormData();
    formData.set("businessName", businessName.trim());
    formData.set("tagline", tagline.trim());
    formData.set("mobile", mobile.trim());
    formData.set("whatsapp", whatsapp.trim());
    formData.set("address", address.trim());
    formData.set("receiptNote", receiptNote.trim());
    formData.set("receiptTerms", receiptTerms.trim());
    formData.set("dailyCapacityKg", String(Number(dailyCapacity)));
    if (removeLogo) formData.set("removeLogo", "1");
    const file = fileInputRef.current?.files?.[0];
    if (file) formData.set("logo", file);

    startTransition(async () => {
      const result = await saveSettingsAction({ ok: false }, formData);
      if (!result.ok) {
        setError(result.error ?? "Could not save the settings.");
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }

      toast.success(result.message ?? "Business settings saved.");
      setExistingLogo(removeLogo ? null : existingLogo);
      if (file) setExistingLogo(objectUrlRef.current);
      if (fileInputRef.current) fileInputRef.current.value = "";
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm font-medium text-red-800"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          {error}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-4 rounded-lg border border-cream-200 bg-cream-100/50 p-3">
        <span className="relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full border border-gold-500/30 bg-white">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="" className="size-full object-cover" />
          ) : (
            <Building2 className="size-7 text-gold-600/50" />
          )}
        </span>
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap gap-2">
            <label
              htmlFor={fileInputId}
              className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-gold-500/35 bg-white px-3 text-xs font-semibold text-brown-800 transition hover:bg-gold-50"
            >
              <ImagePlus className="size-3.5" />
              {preview ? "Change logo" : "Upload logo"}
            </label>
            {preview ? (
              <button
                type="button"
                onClick={clearLogo}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-brown-700/60 transition hover:bg-red-50 hover:text-red-700"
              >
                <Trash2 className="size-3.5" /> Remove
              </button>
            ) : null}
          </div>
          <p className="text-[0.78rem] leading-relaxed text-brown-700/45">
            Appears in the sidebar and on printed orders and receipts. JPG, PNG,
            WEBP or SVG up to 5 MB.
          </p>
          {fieldErrors.logo ? (
            <p className="text-xs font-medium text-red-700">{fieldErrors.logo}</p>
          ) : null}
          <input
            id={fileInputId}
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/svg+xml"
            className="sr-only"
            onChange={(event) => handleFile(event.target.files?.[0] ?? null)}
            disabled={pending}
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field
          label="Business name"
          htmlFor="settings-name"
          required
          error={fieldErrors.businessName}
        >
          <Input
            id="settings-name"
            value={businessName}
            onChange={(event) => setBusinessName(event.target.value)}
            maxLength={120}
            disabled={pending}
          />
        </Field>
        <Field
          label="Tagline"
          htmlFor="settings-tagline"
          required
          error={fieldErrors.tagline}
        >
          <Input
            id="settings-tagline"
            value={tagline}
            onChange={(event) => setTagline(event.target.value)}
            maxLength={200}
            disabled={pending}
          />
        </Field>
        <Field
          label="Mobile number"
          htmlFor="settings-mobile"
          required
          error={fieldErrors.mobile}
        >
          <Input
            id="settings-mobile"
            type="tel"
            value={mobile}
            onChange={(event) => setMobile(event.target.value)}
            disabled={pending}
          />
        </Field>
        <Field
          label="WhatsApp number"
          htmlFor="settings-whatsapp"
          required
          error={fieldErrors.whatsapp}
        >
          <Input
            id="settings-whatsapp"
            type="tel"
            value={whatsapp}
            onChange={(event) => setWhatsapp(event.target.value)}
            disabled={pending}
          />
        </Field>
        <Field
          label="Business address"
          htmlFor="settings-address"
          required
          error={fieldErrors.address}
          className="sm:col-span-2"
        >
          <Textarea
            id="settings-address"
            value={address}
            onChange={(event) => setAddress(event.target.value)}
            rows={2}
            maxLength={600}
            disabled={pending}
          />
        </Field>
        <Field
          label="Receipt footer note"
          htmlFor="settings-receipt-note"
          error={fieldErrors.receiptNote}
          hint="Printed on every order and receipt."
        >
          <Textarea
            id="settings-receipt-note"
            value={receiptNote}
            onChange={(event) => setReceiptNote(event.target.value)}
            rows={3}
            maxLength={1000}
            disabled={pending}
          />
        </Field>
        <Field
          label="Storage / care terms"
          htmlFor="settings-receipt-terms"
          error={fieldErrors.receiptTerms}
          hint="Small print about freshness and storage."
        >
          <Textarea
            id="settings-receipt-terms"
            value={receiptTerms}
            onChange={(event) => setReceiptTerms(event.target.value)}
            rows={3}
            maxLength={1000}
            disabled={pending}
          />
        </Field>
        <Field
          label="Daily kitchen capacity"
          htmlFor="settings-capacity"
          error={fieldErrors.dailyCapacityKg}
          hint="Used on the kitchen board to show the load for each delivery day. Set 0 to hide the capacity meter."
          className="sm:col-span-2"
        >
          <div className="flex items-center gap-2.5">
            <Input
              id="settings-capacity"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.5"
              value={dailyCapacity}
              onChange={(event) => {
                setDailyCapacity(event.target.value);
                setFieldErrors((current) => {
                  const next = { ...current };
                  delete next.dailyCapacityKg;
                  return next;
                });
              }}
              disabled={pending}
              className="max-w-40"
            />
            <span className="text-[0.9rem] text-brown-700/60">
              kg per delivery day
            </span>
          </div>
        </Field>
      </div>

      <div className="flex items-center justify-end gap-2 border-t border-cream-200 pt-4">
        <Button
          type="button"
          loading={pending}
          onClick={handleSave}
          icon={<Save className="size-4" />}
        >
          Save business settings
        </Button>
      </div>
    </div>
  );
}
