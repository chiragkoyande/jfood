"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { deleteOrderAction } from "@/lib/actions/orders";

export function DeleteOrderButton({
  orderId,
  orderNumber,
  redirectTo = "/orders",
}: {
  orderId: string;
  orderNumber: string;
  redirectTo?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleDelete() {
    startTransition(async () => {
      const result = await deleteOrderAction(orderId);
      if (result.ok) {
        toast.success(result.message ?? "Order deleted.");
        setOpen(false);
        router.push(redirectTo);
        router.refresh();
      } else {
        toast.error(result.error ?? "Could not delete the order.");
      }
    });
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="text-red-700 hover:bg-red-50 hover:text-red-800"
        onClick={() => setOpen(true)}
        icon={<Trash2 className="size-4" />}
      >
        Delete order
      </Button>
      <Modal
        open={open}
        onClose={() => {
          if (!pending) setOpen(false);
        }}
        title="Delete this order?"
        description="This permanently removes the order and its line items. Customer records are not deleted."
        size="sm"
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={pending}
            >
              Keep order
            </Button>
            <Button
              type="button"
              variant="danger"
              loading={pending}
              onClick={handleDelete}
            >
              Delete {orderNumber}
            </Button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-brown-700">
          This action cannot be undone. Reports and dashboard totals will update
          immediately.
        </p>
      </Modal>
    </>
  );
}
