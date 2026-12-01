"use client";

import { useState } from "react";
import { AlertCircle, Eye, EyeOff, KeyRound, Loader2, X } from "lucide-react";
import { useForm } from "react-hook-form";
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
import { useResetAdminPasswordMutation } from "@/hooks/use-admins";
import {
  PASSWORD_REQUIREMENTS_HINT,
  resetAdminPasswordSchema,
  type ResetAdminPasswordFormValues,
} from "@/lib/admins/schemas";
import { ApiError } from "@/lib/api/error";
import { applyApiValidationErrors, zodResolver } from "@/lib/forms/zod";
import type { AdminAccount } from "@/types/admin";

interface ResetPasswordModalProps {
  admin: AdminAccount | null;
  onClose: () => void;
}

function ResetPasswordBody({
  admin,
  onClose,
}: {
  admin: AdminAccount;
  onClose: () => void;
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const resetMutation = useResetAdminPasswordMutation();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResetAdminPasswordFormValues>({
    resolver: zodResolver(resetAdminPasswordSchema),
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (values: ResetAdminPasswordFormValues) => {
    setFormError(null);
    try {
      await resetMutation.mutateAsync({
        id: admin.id,
        input: { password: values.password },
      });
      onClose();
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        const hasFieldErrors = applyApiValidationErrors(error, setError);
        if (!hasFieldErrors || error.details.length === 0) {
          setFormError(error.message);
        }
        return;
      }
      setFormError("Unable to reset this account's password right now.");
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
      <div className="space-y-4 px-6 py-5">
        {formError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive-muted px-3.5 py-2.5 text-xs text-destructive"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        ) : null}

        <div className="rounded-lg border border-warning/35 bg-warning-muted/60 px-3.5 py-2.5 text-xs leading-5 text-warning">
          Setting a new password for{" "}
          <span className="font-semibold text-foreground">
            {admin.fullName}
          </span>{" "}
          immediately revokes all {admin.activeSessionCount} active refresh
          session{admin.activeSessionCount === 1 ? "" : "s"}.
        </div>

        <FormField
          label="New password"
          htmlFor="reset-admin-password"
          required
          hint={PASSWORD_REQUIREMENTS_HINT}
          error={errors.password?.message}
        >
          <div className="relative">
            <Input
              id="reset-admin-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              disabled={isSubmitting}
              className="pr-10"
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className="absolute inset-y-0 right-0 inline-flex w-9 cursor-pointer items-center justify-center text-muted-foreground hover:text-foreground"
            >
              {showPassword ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </FormField>

        <FormField
          label="Confirm new password"
          htmlFor="reset-admin-confirm-password"
          required
          error={errors.confirmPassword?.message}
        >
          <Input
            id="reset-admin-confirm-password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            disabled={isSubmitting}
            {...register("confirmPassword")}
          />
        </FormField>
      </div>

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          disabled={isSubmitting}
          onClick={onClose}
          className="cursor-pointer"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isSubmitting}
          className="cursor-pointer"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Resetting...
            </>
          ) : (
            <>
              <KeyRound className="size-4" aria-hidden="true" />
              Reset password
            </>
          )}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function ResetPasswordModal({
  admin,
  onClose,
}: ResetPasswordModalProps) {
  return (
    <Dialog
      open={admin !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent variant="modal" className="max-w-md">
        <DialogHeader>
          <div className="space-y-1 pr-2">
            <DialogTitle>Reset account password</DialogTitle>
            <DialogDescription>
              Issue a new sign-in password for this team member.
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

        {admin ? (
          <ResetPasswordBody
            key={`reset-pw-${admin.id}`}
            admin={admin}
            onClose={onClose}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
