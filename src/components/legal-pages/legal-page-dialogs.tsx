"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import {
  useDeleteLegalPageMutation,
  useUpdateLegalPageStatusMutation,
} from "@/hooks/use-legal-pages";
import { ApiError } from "@/lib/api/error";
import type { LegalPageListItem, LegalPageStatus } from "@/types/legal-page";

export function DeleteLegalPageDialog({
  page,
  onClose,
  onDeleted,
}: {
  page: LegalPageListItem | null;
  onClose: () => void;
  onDeleted?: () => void;
}) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const deleteMutation = useDeleteLegalPageMutation();

  const handleConfirm = async () => {
    if (!page) return;
    setErrorMessage(null);
    try {
      await deleteMutation.mutateAsync(page.id);
      onClose();
      onDeleted?.();
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        setErrorMessage(error.message);
        return;
      }
      setErrorMessage("Unable to delete this legal page right now.");
    }
  };

  return (
    <ConfirmDialog
      open={page !== null}
      onOpenChange={(open) => {
        if (!open) {
          setErrorMessage(null);
          onClose();
        }
      }}
      title="Delete legal page?"
      description={
        page ? (
          <>
            Delete <strong className="text-foreground">{page.title}</strong> (
            <code className="font-mono text-xs">/legal/{page.slug}</code>)? It
            will be removed from the public storefront immediately and its URL
            slug will be released for future use.
          </>
        ) : null
      }
      confirmLabel="Delete page"
      pendingLabel="Deleting..."
      variant="destructive"
      pending={deleteMutation.isPending}
      errorMessage={errorMessage}
      onConfirm={handleConfirm}
    />
  );
}

export function TogglePublishLegalPageDialog({
  target,
  onClose,
}: {
  target: { page: LegalPageListItem; nextStatus: LegalPageStatus } | null;
  onClose: () => void;
}) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const statusMutation = useUpdateLegalPageStatusMutation();

  const isPublishing = target?.nextStatus === "published";

  const handleConfirm = async () => {
    if (!target) return;
    setErrorMessage(null);
    try {
      await statusMutation.mutateAsync({
        id: target.page.id,
        status: target.nextStatus,
      });
      onClose();
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        setErrorMessage(error.message);
        return;
      }
      setErrorMessage("Unable to update publish status right now.");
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
      title={
        isPublishing ? "Publish legal page?" : "Move legal page to draft?"
      }
      description={
        target ? (
          isPublishing ? (
            <>
              Publishing{" "}
              <strong className="text-foreground">{target.page.title}</strong>{" "}
              makes it publicly accessible on the storefront.
            </>
          ) : (
            <>
              Moving{" "}
              <strong className="text-foreground">{target.page.title}</strong>{" "}
              to draft hides it from public storefront visitors until
              republished.
            </>
          )
        ) : null
      }
      confirmLabel={isPublishing ? "Publish page" : "Move to draft"}
      pendingLabel={isPublishing ? "Publishing..." : "Updating..."}
      variant="default"
      pending={statusMutation.isPending}
      errorMessage={errorMessage}
      onConfirm={handleConfirm}
    />
  );
}
