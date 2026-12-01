"use client";

import { useState } from "react";
import { AlertCircle, Loader2, Pencil, X } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { FormField } from "@/components/common/form-field";
import {
  EmailVerificationBadge,
  UserStatusBadge,
} from "@/components/users/user-badges";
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
import { Input } from "@/components/ui/input";
import { useUpdateUserProfileMutation } from "@/hooks/use-users";
import { ApiError } from "@/lib/api/error";
import { applyApiValidationErrors, zodResolver } from "@/lib/forms/zod";
import {
  buildUpdateCustomerProfilePayload,
  updateCustomerProfileSchema,
  type UpdateCustomerProfileFormValues,
} from "@/lib/users/schemas";
import type { CustomerListItem } from "@/types/user";

interface EditUserProfileModalProps {
  user: CustomerListItem | null;
  onClose: () => void;
}

function EditUserProfileBody({
  user,
  onClose,
}: {
  user: CustomerListItem;
  onClose: () => void;
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const mutation = useUpdateUserProfileMutation();

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<UpdateCustomerProfileFormValues>({
    resolver: zodResolver(updateCustomerProfileSchema),
    defaultValues: {
      fullName: user.fullName ?? "",
      phone: user.phone ?? "",
    },
  });

  const watchedValues = useWatch({ control });
  const pendingPayload = buildUpdateCustomerProfilePayload(
    {
      fullName: watchedValues.fullName ?? "",
      phone: watchedValues.phone ?? "",
    },
    { fullName: user.fullName, phone: user.phone }
  );

  const isBusy = isSubmitting || mutation.isPending;

  const onSubmit = async (values: UpdateCustomerProfileFormValues) => {
    setFormError(null);
    const payload = buildUpdateCustomerProfilePayload(values, {
      fullName: user.fullName,
      phone: user.phone,
    });

    if (!payload) {
      onClose();
      return;
    }

    try {
      await mutation.mutateAsync({ id: user.id, input: payload });
      onClose();
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        const mapped = applyApiValidationErrors(error, setError);
        if (!mapped) {
          setFormError(error.message);
        }
        return;
      }
      setFormError("Unable to update customer profile right now.");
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
            <Pencil className="size-4 text-brand" aria-hidden="true" />
            Edit customer details
          </DialogTitle>
          <DialogDescription>
            Update editable storefront contact details. Account email and
            verification state are customer-owned and remain read-only.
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

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted/25 px-4 py-3">
          <div className="min-w-0 space-y-0.5">
            <p className="text-[0.7rem] font-medium uppercase tracking-wider text-muted-foreground">
              Registered email (read-only)
            </p>
            <p className="truncate font-mono text-xs font-medium text-foreground">
              {user.email}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <EmailVerificationBadge verified={user.isEmailVerified} />
            <UserStatusBadge status={user.status} />
          </div>
        </div>

        <FormField
          htmlFor="edit-user-full-name"
          label="Full name"
          error={errors.fullName?.message}
          hint="Leave blank to clear the customer's stored display name."
        >
          <Input
            id="edit-user-full-name"
            type="text"
            placeholder="e.g., Aarav Sharma"
            disabled={isBusy}
            aria-invalid={Boolean(errors.fullName)}
            {...register("fullName")}
          />
        </FormField>

        <FormField
          htmlFor="edit-user-phone"
          label="Phone number"
          error={errors.phone?.message}
          hint="10 to 15 digits with optional + country code (e.g., +91 9876543210). Leave blank to clear."
        >
          <Input
            id="edit-user-phone"
            type="tel"
            placeholder="+91 9876543210"
            disabled={isBusy}
            aria-invalid={Boolean(errors.phone)}
            {...register("phone")}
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
          disabled={isBusy || pendingPayload === null}
          className="cursor-pointer"
        >
          {isBusy ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Saving...
            </>
          ) : (
            "Save changes"
          )}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function EditUserProfileModal({
  user,
  onClose,
}: EditUserProfileModalProps) {
  return (
    <Dialog
      open={user !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent variant="modal" className="max-w-lg">
        {user ? (
          <EditUserProfileBody
            key={`edit-user-${user.id}-${user.updatedAt ?? ""}`}
            user={user}
            onClose={onClose}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
