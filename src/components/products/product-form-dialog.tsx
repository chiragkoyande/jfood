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
  Check,
  ImagePlus,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { saveProductAction } from "@/lib/actions/products";

export type EditableProduct = {
  id: string;
  name: string;
  pricePerKg: number;
  description: string | null;
  active: boolean;
  imageUrl: string | null;
};

export function ProductFormDialog({
  product,
  label,
  variant = "primary",
  size = "md",
}: {
  product?: EditableProduct;
  label?: string;
  variant?: "primary" | "secondary" | "outline" | "ghost" | "gold";
  size?: "sm" | "md" | "lg";
}) {
  const router = useRouter();
  const isEdit = Boolean(product);
  const fileInputId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const objectUrlRef = useRef<string | null>(null);

  const [open, setOpen] = useState(false);
  const [name, setName] = useState(product?.name ?? "");
  const [price, setPrice] = useState(
    product?.pricePerKg ? String(product.pricePerKg) : "",
  );
  const [description, setDescription] = useState(product?.description ?? "");
  const [active, setActive] = useState(product?.active ?? true);
  const [existingImage, setExistingImage] = useState<string | null>(
    product?.imageUrl ?? null,
  );
  const [preview, setPreview] = useState<string | null>(product?.imageUrl ?? null);
  const [removeImage, setRemoveImage] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!open) return;
    setName(product?.name ?? "");
    setPrice(product?.pricePerKg ? String(product.pricePerKg) : "");
    setDescription(product?.description ?? "");
    setActive(product?.active ?? true);
    setExistingImage(product?.imageUrl ?? null);
    setPreview(product?.imageUrl ?? null);
    setRemoveImage(false);
    setError(null);
    setFieldErrors({});
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, [open, product]);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    };
  }, []);

  function handleFile(file: File | null) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setFieldErrors((current) => ({
        ...current,
        image: "Choose a JPG, PNG, WEBP or GIF image.",
      }));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFieldErrors((current) => ({
        ...current,
        image: "Image must be 5 MB or smaller.",
      }));
      return;
    }

    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    objectUrlRef.current = URL.createObjectURL(file);
    setPreview(objectUrlRef.current);
    setRemoveImage(false);
    setFieldErrors((current) => {
      const next = { ...current };
      delete next.image;
      return next;
    });
  }

  function clearImage() {
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setPreview(null);
    setRemoveImage(Boolean(existingImage));
  }

  function handleSave() {
    const errors: Record<string, string> = {};
    if (!name.trim()) errors.name = "Product name is required.";
    const numericPrice = Number(price);
    if (price.trim() === "" || !Number.isFinite(numericPrice)) {
      errors.pricePerKg = "Enter a valid price.";
    } else if (numericPrice < 0) {
      errors.pricePerKg = "Price cannot be negative.";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setError("Please check the highlighted fields.");
      return;
    }

    setError(null);
    setFieldErrors({});

    const formData = new FormData();
    if (product) formData.set("id", product.id);
    formData.set("name", name.trim());
    formData.set("pricePerKg", String(numericPrice));
    formData.set("description", description.trim());
    if (active) formData.set("active", "on");
    if (removeImage) formData.set("removeImage", "1");
    const file = fileInputRef.current?.files?.[0];
    if (file) formData.set("image", file);

    startTransition(async () => {
      const result = await saveProductAction({ ok: false }, formData);
      if (!result.ok) {
        setError(result.error ?? "Could not save the product.");
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }
      toast.success(result.message ?? "Product saved.");
      setOpen(false);
      router.refresh();
    });
  }

  return (
    <>
      <Button
        type="button"
        variant={variant}
        size={size}
        icon={
          isEdit ? <Pencil className="size-3.5" /> : <Plus className="size-4" />
        }
        onClick={() => setOpen(true)}
      >
        {label ?? (isEdit ? "Edit" : "Add product")}
      </Button>

      <Modal
        open={open}
        onClose={() => {
          if (!pending) setOpen(false);
        }}
        title={isEdit ? `Edit ${product?.name}` : "Add a product"}
        description={
          isEdit
            ? "Changes to name or price apply to new orders only. Saved order items keep their original name and rate."
            : "Add a Faral item with its rate per kilogram. It will appear in the quick-order picker."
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
              icon={<Check className="size-4" />}
            >
              {isEdit ? "Save changes" : "Add product"}
            </Button>
          </>
        }
      >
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
            <span className="relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-gold-500/25 bg-white">
              {preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={preview}
                  alt=""
                  className="size-full object-cover"
                />
              ) : (
                <ImagePlus className="size-6 text-gold-600/50" />
              )}
            </span>
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap gap-2">
                <label
                  htmlFor={fileInputId}
                  className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-gold-500/35 bg-white px-3 text-xs font-semibold text-brown-800 transition hover:bg-gold-50"
                >
                  <ImagePlus className="size-3.5" />
                  {preview ? "Change photo" : "Add photo"}
                </label>
                {preview ? (
                  <button
                    type="button"
                    onClick={clearImage}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-brown-700/60 transition hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="size-3.5" /> Remove
                  </button>
                ) : null}
              </div>
              <p className="text-[0.78rem] leading-relaxed text-brown-700/45">
                JPG, PNG, WEBP or GIF · up to 5 MB. Photos are stored privately
                and shown through secure links.
              </p>
              {fieldErrors.image ? (
                <p className="text-xs font-medium text-red-700">
                  {fieldErrors.image}
                </p>
              ) : null}
              <input
                id={fileInputId}
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="sr-only"
                onChange={(event) =>
                  handleFile(event.target.files?.[0] ?? null)
                }
                disabled={pending}
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              label="Product name"
              htmlFor="product-name"
              required
              error={fieldErrors.name}
            >
              <Input
                id="product-name"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setFieldErrors((current) => {
                    const next = { ...current };
                    delete next.name;
                    return next;
                  });
                }}
                placeholder="e.g. Chakli"
                maxLength={100}
                disabled={pending}
              />
            </Field>

            <Field
              label="Price per kg"
              htmlFor="product-price"
              required
              error={fieldErrors.pricePerKg}
            >
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-brown-700/45">
                  ₹
                </span>
                <Input
                  id="product-price"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  value={price}
                  onChange={(event) => {
                    setPrice(event.target.value);
                    setFieldErrors((current) => {
                      const next = { ...current };
                      delete next.pricePerKg;
                      return next;
                    });
                  }}
                  placeholder="550"
                  className="pl-8"
                  disabled={pending}
                />
              </div>
            </Field>

            <Field
              label="Description"
              htmlFor="product-description"
              error={fieldErrors.description}
              hint="Optional. Shown on the product card."
              className="sm:col-span-2"
            >
              <Textarea
                id="product-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="e.g. Crisp, hand-rolled rice flour spirals."
                rows={2}
                maxLength={1000}
                disabled={pending}
              />
            </Field>
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-cream-200 bg-white/70 px-3.5 py-3">
            <input
              type="checkbox"
              checked={active}
              onChange={(event) => setActive(event.target.checked)}
              className="mt-0.5 size-4 accent-maroon-800"
              disabled={pending}
            />
            <span>
              <span className="block text-sm font-semibold text-maroon-900">
                Available for new orders
              </span>
              <span className="mt-0.5 block text-[0.88rem] leading-relaxed text-brown-700/55">
                Inactive products stay in reports and old orders but are hidden
                from the order picker.
              </span>
            </span>
          </label>
        </div>
      </Modal>
    </>
  );
}
