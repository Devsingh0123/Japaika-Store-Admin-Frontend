"use client";

import { useState } from "react";
import { AlertCircle, Eye, EyeOff, Loader2, Shield, UserPlus, X } from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { PermissionMatrix } from "@/components/admins/permission-matrix";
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
import { Select } from "@/components/ui/select";
import {
  useCreateAdminMutation,
  useUpdateAdminMutation,
} from "@/hooks/use-admins";
import {
  ADMIN_STATUS_LABELS,
  ADMIN_STATUS_OPTIONS,
  createAdminFormSchema,
  PASSWORD_REQUIREMENTS_HINT,
  updateAdminFormSchema,
  type CreateAdminFormValues,
  type UpdateAdminFormValues,
} from "@/lib/admins/schemas";
import { ApiError } from "@/lib/api/error";
import type { PermissionModuleGroup } from "@/lib/auth/permissions";
import { ADMIN_ROLE_DESCRIPTIONS, ADMIN_ROLE_LABELS } from "@/lib/auth/rbac";
import { applyApiValidationErrors, zodResolver } from "@/lib/forms/zod";
import type { AdminAccount } from "@/types/admin";
import { ADMIN_ROLES, type AdminRole } from "@/types/api";

interface AdminFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingAdmin: AdminAccount | null;
  currentAdminId: string | undefined;
  permissionModules?: readonly PermissionModuleGroup[];
}

function CreateAdminBody({
  permissionModules,
  onClose,
}: {
  permissionModules?: readonly PermissionModuleGroup[];
  onClose: () => void;
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const createMutation = useCreateAdminMutation();

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreateAdminFormValues>({
    resolver: zodResolver(createAdminFormSchema),
    defaultValues: {
      email: "",
      fullName: "",
      password: "",
      confirmPassword: "",
      role: "employee",
      status: "active",
      permissions: [],
    },
  });

  const watchedRole = useWatch({ control, name: "role" });

  const onSubmit = async (values: CreateAdminFormValues) => {
    setFormError(null);
    try {
      await createMutation.mutateAsync({
        email: values.email.trim().toLowerCase(),
        fullName: values.fullName.trim(),
        password: values.password,
        role: values.role,
        status: values.status,
        permissions:
          values.role === "super_admin" ? undefined : values.permissions,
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
      setFormError("Unable to create admin account right now.");
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
      <div className="max-h-[72vh] space-y-5 overflow-y-auto px-6 py-5">
        {formError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive-muted px-3.5 py-2.5 text-xs text-destructive"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Full name"
            htmlFor="create-admin-name"
            required
            error={errors.fullName?.message}
          >
            <Input
              id="create-admin-name"
              placeholder="e.g. Ananya Sharma"
              disabled={isSubmitting}
              {...register("fullName")}
            />
          </FormField>

          <FormField
            label="Work email"
            htmlFor="create-admin-email"
            required
            error={errors.email?.message}
          >
            <Input
              id="create-admin-email"
              type="email"
              placeholder="ananya@japaika.com"
              disabled={isSubmitting}
              {...register("email")}
            />
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Temporary password"
            htmlFor="create-admin-password"
            required
            hint={PASSWORD_REQUIREMENTS_HINT}
            error={errors.password?.message}
          >
            <div className="relative">
              <Input
                id="create-admin-password"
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
            label="Confirm password"
            htmlFor="create-admin-confirm-password"
            required
            error={errors.confirmPassword?.message}
          >
            <Input
              id="create-admin-confirm-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              disabled={isSubmitting}
              {...register("confirmPassword")}
            />
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Account role"
            htmlFor="create-admin-role"
            required
            hint={ADMIN_ROLE_DESCRIPTIONS[watchedRole as AdminRole]}
            error={errors.role?.message}
          >
            <Select
              id="create-admin-role"
              disabled={isSubmitting}
              {...register("role")}
            >
              {ADMIN_ROLES.map((roleKey) => (
                <option key={roleKey} value={roleKey}>
                  {ADMIN_ROLE_LABELS[roleKey]}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField
            label="Initial status"
            htmlFor="create-admin-status"
            required
            hint="Suspended accounts cannot sign in until activated."
            error={errors.status?.message}
          >
            <Select
              id="create-admin-status"
              disabled={isSubmitting}
              {...register("status")}
            >
              {ADMIN_STATUS_OPTIONS.map((statusKey) => (
                <option key={statusKey} value={statusKey}>
                  {ADMIN_STATUS_LABELS[statusKey]}
                </option>
              ))}
            </Select>
          </FormField>
        </div>

        <div className="space-y-2 border-t border-border pt-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-foreground">
                Module permissions
              </h3>
              <p className="text-xs text-muted-foreground">
                Explicitly choose what this account can read and modify.
              </p>
            </div>
          </div>

          <Controller
            control={control}
            name="permissions"
            render={({ field }) => (
              <PermissionMatrix
                role={watchedRole}
                value={field.value}
                onChange={field.onChange}
                modules={permissionModules}
                disabled={isSubmitting}
              />
            )}
          />
        </div>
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
              Creating...
            </>
          ) : (
            <>
              <UserPlus className="size-4" aria-hidden="true" />
              Create account
            </>
          )}
        </Button>
      </DialogFooter>
    </form>
  );
}

function EditAdminBody({
  admin,
  isSelf,
  permissionModules,
  onClose,
}: {
  admin: AdminAccount;
  isSelf: boolean;
  permissionModules?: readonly PermissionModuleGroup[];
  onClose: () => void;
}) {
  const [formError, setFormError] = useState<string | null>(null);
  const updateMutation = useUpdateAdminMutation();

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<UpdateAdminFormValues>({
    resolver: zodResolver(updateAdminFormSchema),
    defaultValues: {
      fullName: admin.fullName,
      role: admin.role,
      permissions: admin.permissions ?? [],
    },
  });

  const watchedRole = useWatch({ control, name: "role" });

  const onSubmit = async (values: UpdateAdminFormValues) => {
    setFormError(null);
    try {
      await updateMutation.mutateAsync({
        id: admin.id,
        input: {
          fullName: values.fullName.trim(),
          role: isSelf ? undefined : values.role,
          permissions:
            values.role === "super_admin" ? undefined : values.permissions,
        },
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
      setFormError("Unable to update this admin account right now.");
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
      <div className="max-h-[72vh] space-y-5 overflow-y-auto px-6 py-5">
        {formError ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive-muted px-3.5 py-2.5 text-xs text-destructive"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        ) : null}

        <div className="rounded-lg border border-border bg-muted/25 px-3.5 py-2.5 text-xs">
          <span className="text-muted-foreground">Account email: </span>
          <span className="font-mono font-medium text-foreground">
            {admin.email}
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Full name"
            htmlFor="edit-admin-name"
            required
            error={errors.fullName?.message}
          >
            <Input
              id="edit-admin-name"
              disabled={isSubmitting}
              {...register("fullName")}
            />
          </FormField>

          <FormField
            label="Account role"
            htmlFor="edit-admin-role"
            required
            hint={
              isSelf
                ? "Your own Super Admin role cannot be changed."
                : ADMIN_ROLE_DESCRIPTIONS[watchedRole as AdminRole]
            }
            error={errors.role?.message}
          >
            <Select
              id="edit-admin-role"
              disabled={isSubmitting || isSelf}
              {...register("role")}
            >
              {ADMIN_ROLES.map((roleKey) => (
                <option key={roleKey} value={roleKey}>
                  {ADMIN_ROLE_LABELS[roleKey]}
                </option>
              ))}
            </Select>
          </FormField>
        </div>

        <div className="space-y-2 border-t border-border pt-4">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Module permissions
            </h3>
            <p className="text-xs text-muted-foreground">
              Changes take effect on the account&apos;s API requests immediately.
            </p>
          </div>

          <Controller
            control={control}
            name="permissions"
            render={({ field }) => (
              <PermissionMatrix
                role={watchedRole}
                value={field.value}
                onChange={field.onChange}
                modules={permissionModules}
                disabled={isSubmitting}
              />
            )}
          />
        </div>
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
              Saving...
            </>
          ) : (
            <>
              <Shield className="size-4" aria-hidden="true" />
              Save changes
            </>
          )}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function AdminFormModal({
  open,
  onOpenChange,
  editingAdmin,
  currentAdminId,
  permissionModules,
}: AdminFormModalProps) {
  const isEditing = editingAdmin !== null;
  const isSelf =
    editingAdmin !== null &&
    Boolean(currentAdminId) &&
    editingAdmin.id === currentAdminId;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent variant="modal" className="max-w-3xl">
        <DialogHeader>
          <div className="space-y-1 pr-2">
            <DialogTitle>
              {isEditing
                ? `Edit "${editingAdmin.fullName}"`
                : "Create admin account"}
            </DialogTitle>
            <DialogDescription>
              {isEditing
                ? "Update profile details, account privilege role, and module permissions."
                : "Create a new portal user and explicitly assign only the permissions their role requires."}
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

        {open ? (
          isEditing ? (
            <EditAdminBody
              key={`edit-${editingAdmin.id}-${editingAdmin.updatedAt ?? ""}`}
              admin={editingAdmin}
              isSelf={isSelf}
              permissionModules={permissionModules}
              onClose={() => onOpenChange(false)}
            />
          ) : (
            <CreateAdminBody
              key="create-admin"
              permissionModules={permissionModules}
              onClose={() => onOpenChange(false)}
            />
          )
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
