"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import {
  useDeleteFaqMutation,
  useUpdateFaqStatusMutation,
} from "@/hooks/use-faqs";
import { ApiError } from "@/lib/api/error";
import type { FaqListItem, FaqStatus } from "@/types/faq";

export function DeleteFaqDialog({
  faq,
  onClose,
  onDeleted,
}: {
  faq: FaqListItem | null;
  onClose: () => void;
  onDeleted?: () => void;
}) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const deleteMutation = useDeleteFaqMutation();

  const handleConfirm = async () => {
    if (!faq) return;
    setErrorMessage(null);
    try {
      await deleteMutation.mutateAsync(faq.id);
      onClose();
      onDeleted?.();
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        setErrorMessage(error.message);
        return;
      }
      setErrorMessage("Unable to delete this FAQ right now.");
    }
  };

  return (
    <ConfirmDialog
      open={faq !== null}
      onOpenChange={(open) => {
        if (!open) {
          setErrorMessage(null);
          onClose();
        }
      }}
      title="Delete FAQ?"
      description={
        faq ? (
          <>
            Delete <strong className="text-foreground">{faq.question}</strong>?
            It will be removed from customer-facing FAQ listings immediately.
          </>
        ) : null
      }
      confirmLabel="Delete FAQ"
      pendingLabel="Deleting..."
      variant="destructive"
      pending={deleteMutation.isPending}
      errorMessage={errorMessage}
      onConfirm={handleConfirm}
    />
  );
}

export function TogglePublishFaqDialog({
  target,
  onClose,
}: {
  target: { faq: FaqListItem; nextStatus: FaqStatus } | null;
  onClose: () => void;
}) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const statusMutation = useUpdateFaqStatusMutation();

  const isPublishing = target?.nextStatus === "published";

  const handleConfirm = async () => {
    if (!target) return;
    setErrorMessage(null);
    try {
      await statusMutation.mutateAsync({
        id: target.faq.id,
        status: target.nextStatus,
      });
      onClose();
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        setErrorMessage(error.message);
        return;
      }
      setErrorMessage("Unable to update FAQ publish status right now.");
    }
  };

  return (
    <ConfirmDialog
      open={target !== null}
      onOpenChange={(open) => {
        if (!open) {
          setErrorMessage(null);
          onClose();
        }
      }}
      title={isPublishing ? "Publish FAQ live?" : "Move FAQ to draft?"}
      description={
        target ? (
          isPublishing ? (
            <>
              Publishing{" "}
              <strong className="text-foreground">{target.faq.question}</strong>{" "}
              makes it visible in storefront FAQ sections.
            </>
          ) : (
            <>
              Moving{" "}
              <strong className="text-foreground">{target.faq.question}</strong>{" "}
              to draft hides it from public storefront visitors until
              republished.
            </>
          )
        ) : null
      }
      confirmLabel={isPublishing ? "Publish FAQ" : "Move to draft"}
      pendingLabel={isPublishing ? "Publishing..." : "Updating..."}
      variant="default"
      pending={statusMutation.isPending}
      errorMessage={errorMessage}
      onConfirm={handleConfirm}
    />
  );
}
