"use client";

import { useState } from "react";
import { AlertCircle, KeyRound, Loader2, X } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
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
import { Input } from "@/components/ui/input";
import { useChangePasswordMutation } from "@/hooks/use-auth";
import { ApiError } from "@/lib/api/error";
import { applyApiValidationErrors, zodResolver } from "@/lib/forms/zod";

const PASSWORD_COMPLEXITY_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,128}$/;

const changePasswordSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "Current password is required.")
      .max(128, "Password must not exceed 128 characters."),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters.")
      .max(128, "Password must not exceed 128 characters.")
      .regex(
        PASSWORD_COMPLEXITY_REGEX,
        "Include at least one uppercase letter, one lowercase letter, and one number."
      ),
    confirmPassword: z.string().min(1, "Please confirm your new password."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  });

type ChangePasswordValues = z.infer<typeof changePasswordSchema>;

function ChangePasswordBody({ onClose }: { onClose: () => void }) {
  const [formError, setFormError] = useState<string | null>(null);
  const mutation = useChangePasswordMutation();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const isBusy = isSubmitting || mutation.isPending;

  const onSubmit = async (values: ChangePasswordValues) => {
    setFormError(null);
    try {
      await mutation.mutateAsync({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      onClose();
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        const mapped = applyApiValidationErrors(error, setError);
        if (!mapped) {
          setFormError(error.message);
        }
        return;
      }
      setFormError("Unable to change password right now. Please try again.");
    }
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="flex min-h-0 flex-1 flex-col"
      noValidate
    >
      <DialogHeader className="shrink-0">
        <div className="min-w-0 space-y-1">
          <DialogTitle className="flex items-center gap-2">
            <KeyRound className="size-4 text-brand" aria-hidden="true" />
            Change your password
          </DialogTitle>
          <DialogDescription>
            Updating your password refreshes this session and signs out any other
            active devices.
          </DialogDescription>
        </div>
        <DialogClose
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Close modal"
            />
          }
        >
          <X className="size-4" />
        </DialogClose>
      </DialogHeader>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5">
        {formError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive-soft px-3.5 py-2.5 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        ) : null}

        <FormField
          htmlFor="own-current-password"
          label="Current password"
          required
          error={errors.currentPassword?.message}
        >
          <Input
            id="own-current-password"
            type="password"
            autoComplete="current-password"
            disabled={isBusy}
            aria-invalid={Boolean(errors.currentPassword)}
            {...register("currentPassword")}
          />
        </FormField>

        <FormField
          htmlFor="own-new-password"
          label="New password"
          required
          error={errors.newPassword?.message}
          hint="8–128 characters with uppercase, lowercase, and at least one number."
        >
          <Input
            id="own-new-password"
            type="password"
            autoComplete="new-password"
            disabled={isBusy}
            aria-invalid={Boolean(errors.newPassword)}
            {...register("newPassword")}
          />
        </FormField>

        <FormField
          htmlFor="own-confirm-password"
          label="Confirm new password"
          required
          error={errors.confirmPassword?.message}
        >
          <Input
            id="own-confirm-password"
            type="password"
            autoComplete="new-password"
            disabled={isBusy}
            aria-invalid={Boolean(errors.confirmPassword)}
            {...register("confirmPassword")}
          />
        </FormField>
      </div>

      <DialogFooter className="shrink-0">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={isBusy}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={isBusy}>
          {isBusy ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Updating...
            </>
          ) : (
            "Update password"
          )}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function ChangePasswordModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent variant="modal" className="max-w-md">
        {open ? (
          <ChangePasswordBody onClose={() => onOpenChange(false)} />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
