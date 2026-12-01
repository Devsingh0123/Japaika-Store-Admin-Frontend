"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  Loader2,
  ShieldAlert,
  X,
} from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { FormField } from "@/components/common/form-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import {
  USERS_QUERY_KEY,
  useBlockUserMutation,
  useUnblockUserMutation,
} from "@/hooks/use-users";
import { ApiError } from "@/lib/api/error";
import { applyApiValidationErrors, zodResolver } from "@/lib/forms/zod";
import {
  BLOCK_REASON_PRESETS,
  blockCustomerSchema,
  unblockCustomerSchema,
  type BlockCustomerFormValues,
  type UnblockCustomerFormValues,
} from "@/lib/users/schemas";
import type { CustomerListItem } from "@/types/user";

interface BlockUserModalProps {
  user: CustomerListItem | null;
  activeSessionCount?: number;
  onClose: () => void;
}

function BlockUserBody({
  user,
  activeSessionCount,
  onClose,
}: {
  user: CustomerListItem;
  activeSessionCount?: number;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const mutation = useBlockUserMutation();

  const {
    register,
    control,
    setValue,
    setError,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<BlockCustomerFormValues>({
    resolver: zodResolver(blockCustomerSchema),
    defaultValues: { reason: "" },
  });

  const reasonValue = useWatch({ control, name: "reason" }) ?? "";
  const isBusy = isSubmitting || mutation.isPending;

  const onSubmit = async (values: BlockCustomerFormValues) => {
    setFormError(null);
    try {
      await mutation.mutateAsync({
        id: user.id,
        input: { reason: values.reason.trim() },
      });
      onClose();
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        if (error.status === 409) {
          queryClient.invalidateQueries({ queryKey: USERS_QUERY_KEY });
        }
        const mapped = applyApiValidationErrors(error, setError);
        if (!mapped) {
          setFormError(error.message);
        }
        return;
      }
      setFormError("Unable to block customer account right now.");
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="flex min-h-0 flex-1 flex-col"
      noValidate
    >
      <DialogHeader className="shrink-0">
        <div className="min-w-0 space-y-1 pr-2">
          <DialogTitle className="flex items-center gap-2 text-destructive">
            <Ban className="size-4" aria-hidden="true" />
            Block customer account
          </DialogTitle>
          <DialogDescription>
            Suspend{" "}
            <span className="font-medium text-foreground">
              {user.fullName || user.email}
            </span>{" "}
            from signing in or placing storefront orders.
          </DialogDescription>
        </div>
        <DialogClose
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Close modal"
              className="cursor-pointer"
            >
              <X className="size-4" aria-hidden="true" />
            </Button>
          }
        />
      </DialogHeader>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5">
        {formError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive-muted px-3.5 py-2.5 text-xs text-destructive"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        ) : null}

        <div className="rounded-xl border border-destructive/30 bg-destructive-muted/60 p-3.5 text-xs leading-5 text-foreground">
          <div className="flex items-start gap-2.5">
            <ShieldAlert
              className="mt-0.5 size-4 shrink-0 text-destructive"
              aria-hidden="true"
            />
            <div className="space-y-1">
              <p className="font-semibold text-destructive">
                Immediate security impact
              </p>
              <ul className="list-disc space-y-0.5 pl-4 text-muted-foreground">
                <li>Account status changes immediately to Blocked (suspended).</li>
                <li>
                  {typeof activeSessionCount === "number"
                    ? `${activeSessionCount} active storefront session${
                        activeSessionCount === 1 ? "" : "s"
                      } and any unrevoked tokens will be revoked.`
                    : "All active storefront refresh tokens will be revoked."}
                </li>
                <li>All pending login OTP codes for {user.email} will be invalidated.</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-medium text-muted-foreground">
            Quick reason templates
          </p>
          <div className="flex flex-wrap gap-1.5">
            {BLOCK_REASON_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                disabled={isBusy}
                onClick={() =>
                  setValue("reason", preset, {
                    shouldDirty: true,
                    shouldValidate: true,
                  })
                }
                className="cursor-pointer rounded-md border border-border bg-card px-2.5 py-1 text-left text-xs text-foreground transition-colors hover:border-brand/40 hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        <FormField
          htmlFor="block-user-reason"
          label="Audit reason"
          required
          error={errors.reason?.message}
          hint={`${reasonValue.trim().length} / 255 characters (minimum 3). Logged in backend audit trail.`}
        >
          <Textarea
            id="block-user-reason"
            rows={3}
            placeholder="Explain why this customer account is being blocked..."
            disabled={isBusy}
            aria-invalid={Boolean(errors.reason)}
            {...register("reason")}
          />
        </FormField>
      </div>

      <DialogFooter className="shrink-0">
        <Button
          type="button"
          variant="outline"
          disabled={isBusy}
          onClick={onClose}
          className="cursor-pointer"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          variant="destructive"
          disabled={isBusy}
          className="cursor-pointer"
        >
          {isBusy ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Blocking...
            </>
          ) : (
            <>
              <Ban className="size-4" aria-hidden="true" />
              Block account
            </>
          )}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function BlockUserModal({
  user,
  activeSessionCount,
  onClose,
}: BlockUserModalProps) {
  return (
    <Dialog
      open={user !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent variant="modal" className="max-w-lg">
        {user ? (
          <BlockUserBody
            key={`block-user-${user.id}`}
            user={user}
            activeSessionCount={activeSessionCount}
            onClose={onClose}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

interface UnblockUserModalProps {
  user: CustomerListItem | null;
  onClose: () => void;
}

function UnblockUserBody({
  user,
  onClose,
}: {
  user: CustomerListItem;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const mutation = useUnblockUserMutation();

  const {
    register,
    setError,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<UnblockCustomerFormValues>({
    resolver: zodResolver(unblockCustomerSchema),
    defaultValues: { reason: "" },
  });

  const isBusy = isSubmitting || mutation.isPending;

  const onSubmit = async (values: UnblockCustomerFormValues) => {
    setFormError(null);
    const trimmedReason = values.reason.trim();
    try {
      await mutation.mutateAsync({
        id: user.id,
        input: trimmedReason ? { reason: trimmedReason } : {},
      });
      onClose();
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        if (error.status === 409) {
          queryClient.invalidateQueries({ queryKey: USERS_QUERY_KEY });
        }
        const mapped = applyApiValidationErrors(error, setError);
        if (!mapped) {
          setFormError(error.message);
        }
        return;
      }
      setFormError("Unable to unblock customer account right now.");
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="flex min-h-0 flex-1 flex-col"
      noValidate
    >
      <DialogHeader className="shrink-0">
        <div className="min-w-0 space-y-1 pr-2">
          <DialogTitle className="flex items-center gap-2">
            <CheckCircle2 className="size-4 text-success" aria-hidden="true" />
            Unblock customer account
          </DialogTitle>
          <DialogDescription>
            Restore active access for{" "}
            <span className="font-medium text-foreground">
              {user.fullName || user.email}
            </span>
            .
          </DialogDescription>
        </div>
        <DialogClose
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Close modal"
              className="cursor-pointer"
            >
              <X className="size-4" aria-hidden="true" />
            </Button>
          }
        />
      </DialogHeader>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5">
        {formError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive-muted px-3.5 py-2.5 text-xs text-destructive"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        ) : null}

        <div className="rounded-xl border border-border bg-muted/25 p-3.5 text-xs leading-5 text-muted-foreground">
          The customer&apos;s account status will change back to{" "}
          <span className="font-medium text-foreground">Active</span>.
          Previously revoked sessions remain revoked, so the customer will sign
          in fresh with a new email OTP.
        </div>

        <FormField
          htmlFor="unblock-user-reason"
          label="Audit note (optional)"
          error={errors.reason?.message}
          hint="Optional note up to 255 characters for the backend audit log."
        >
          <Textarea
            id="unblock-user-reason"
            rows={3}
            placeholder="e.g., Identity re-verified by support..."
            disabled={isBusy}
            aria-invalid={Boolean(errors.reason)}
            {...register("reason")}
          />
        </FormField>
      </div>

      <DialogFooter className="shrink-0">
        <Button
          type="button"
          variant="outline"
          disabled={isBusy}
          onClick={onClose}
          className="cursor-pointer"
        >
          Cancel
        </Button>
        <Button type="submit" disabled={isBusy} className="cursor-pointer">
          {isBusy ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Unblocking...
            </>
          ) : (
            <>
              <CheckCircle2 className="size-4" aria-hidden="true" />
              Unblock account
            </>
          )}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function UnblockUserModal({ user, onClose }: UnblockUserModalProps) {
  return (
    <Dialog
      open={user !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent variant="modal" className="max-w-lg">
        {user ? (
          <UnblockUserBody
            key={`unblock-user-${user.id}`}
            user={user}
            onClose={onClose}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
