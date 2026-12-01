"use client";

import { CheckSquare, ShieldAlert, ShieldCheck, Sparkles, Square } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DEFAULT_PERMISSION_MODULES,
  PERMISSION_PRESETS,
  togglePermissionWithDependencies,
  type PermissionModuleGroup,
} from "@/lib/auth/permissions";
import { cn } from "@/lib/utils";
import type { AdminRole } from "@/types/api";
import { PERMISSION_KEYS, type PermissionKey } from "@/types/auth";

interface PermissionMatrixProps {
  role: AdminRole;
  value: readonly PermissionKey[];
  onChange: (next: PermissionKey[]) => void;
  modules?: readonly PermissionModuleGroup[];
  disabled?: boolean;
}

export function PermissionMatrix({
  role,
  value,
  onChange,
  modules = DEFAULT_PERMISSION_MODULES,
  disabled = false,
}: PermissionMatrixProps) {
  const allModuleKeys = modules.flatMap((mod) =>
    mod.permissions.map((perm) => perm.key)
  );
  const totalCount =
    allModuleKeys.length > 0 ? allModuleKeys.length : PERMISSION_KEYS.length;

  if (role === "super_admin") {
    return (
      <div className="rounded-xl border border-brand/30 bg-brand-muted/50 p-4 text-sm">
        <div className="flex items-start gap-3">
          <ShieldCheck
            className="mt-0.5 size-5 shrink-0 text-brand"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <p className="font-semibold text-foreground">
              Unrestricted Super Admin access
            </p>
            <p className="text-xs leading-5 text-muted-foreground">
              Super Admin accounts automatically hold full platform governance
              and bypass all {totalCount} module permission checks, including
              Admin Management. Granular permissions cannot be assigned or
              restricted on a Super Admin.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const selectedSet = new Set<PermissionKey>(value);

  const handleToggleOne = (key: PermissionKey, checked: boolean) => {
    if (disabled) return;
    onChange(togglePermissionWithDependencies(value, key, checked, modules));
  };

  const handleToggleModule = (mod: PermissionModuleGroup) => {
    if (disabled) return;
    const modKeys = mod.permissions.map((p) => p.key);
    const allSelected = modKeys.every((k) => selectedSet.has(k));

    let next = [...value];
    if (allSelected) {
      for (const key of modKeys) {
        if (next.includes(key)) {
          next = togglePermissionWithDependencies(next, key, false, modules);
        }
      }
    } else {
      for (const key of modKeys) {
        if (!next.includes(key)) {
          next = togglePermissionWithDependencies(next, key, true, modules);
        }
      }
    }
    onChange(next);
  };

  const handleSelectAll = () => {
    if (disabled) return;
    onChange(
      allModuleKeys.length > 0 ? [...allModuleKeys] : [...PERMISSION_KEYS]
    );
  };

  const handleClearAll = () => {
    if (disabled) return;
    onChange([]);
  };

  const handleApplyPreset = (presetKeys: readonly PermissionKey[]) => {
    if (disabled) return;
    let next: PermissionKey[] = [];
    for (const key of presetKeys) {
      next = togglePermissionWithDependencies(next, key, true, modules);
    }
    onChange(next);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar & Presets */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-muted/25 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Badge
              variant={value.length === 0 ? "warning" : "brand"}
              className="tabular-nums"
            >
              {value.length} / {totalCount} assigned
            </Badge>
            <span className="text-xs text-muted-foreground">
              Dependent read permissions are checked automatically.
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled || value.length === totalCount}
              onClick={handleSelectAll}
              className="h-7 cursor-pointer px-2.5 text-xs"
            >
              <CheckSquare className="size-3.5" aria-hidden="true" />
              Select all
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled || value.length === 0}
              onClick={handleClearAll}
              className="h-7 cursor-pointer px-2.5 text-xs"
            >
              <Square className="size-3.5" aria-hidden="true" />
              Clear all
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 border-t border-border/70 pt-2.5">
          <span className="mr-1 inline-flex items-center gap-1 text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground">
            <Sparkles className="size-3" aria-hidden="true" />
            Quick presets:
          </span>
          {PERMISSION_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              disabled={disabled}
              onClick={() => handleApplyPreset(preset.keys)}
              className="cursor-pointer rounded-md border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:border-brand/40 hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {value.length === 0 ? (
          <div className="flex items-start gap-2 rounded-lg border border-warning/35 bg-warning-muted/60 px-3 py-2 text-xs text-warning">
            <ShieldAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            <span>
              No permissions selected. This account will be able to sign in and
              open the dashboard overview, but every store module will be locked
              until permissions are granted.
            </span>
          </div>
        ) : null}
      </div>

      {/* Module Groups */}
      <div className="grid gap-3">
        {modules.map((mod) => {
          const modSelectedCount = mod.permissions.filter((p) =>
            selectedSet.has(p.key)
          ).length;
          const allModSelected = modSelectedCount === mod.permissions.length;

          return (
            <div
              key={mod.module}
              className="overflow-hidden rounded-xl border border-border bg-card"
            >
              <div className="flex items-center justify-between gap-2 border-b border-border bg-muted/20 px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground">
                    {mod.moduleLabel}
                  </h4>
                  <Badge variant="muted" className="tabular-nums text-[0.68rem]">
                    {modSelectedCount}/{mod.permissions.length}
                  </Badge>
                </div>

                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => handleToggleModule(mod)}
                  className="cursor-pointer text-xs font-medium text-brand hover:underline disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {allModSelected ? "Clear module" : "Select module"}
                </button>
              </div>

              <div className="divide-y divide-border/70">
                {mod.permissions.map((perm) => {
                  const checked = selectedSet.has(perm.key);
                  const checkboxId = `perm-${perm.key}`;

                  return (
                    <label
                      key={perm.key}
                      htmlFor={checkboxId}
                      className={cn(
                        "flex cursor-pointer items-start gap-3 px-4 py-2.5 transition-colors hover:bg-muted/25",
                        checked && "bg-brand-muted/20",
                        disabled && "cursor-not-allowed opacity-60"
                      )}
                    >
                      <input
                        id={checkboxId}
                        type="checkbox"
                        checked={checked}
                        disabled={disabled}
                        onChange={(e) =>
                          handleToggleOne(perm.key, e.target.checked)
                        }
                        className="mt-1 size-4 shrink-0 cursor-pointer rounded border-border accent-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-medium text-foreground">
                            {perm.label}
                          </span>
                          <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.68rem] text-muted-foreground">
                            {perm.key}
                          </code>
                        </div>
                        <p className="text-xs leading-4.5 text-muted-foreground">
                          {perm.description}
                        </p>
                        {perm.requires.length > 0 ? (
                          <p className="text-[0.7rem] text-muted-foreground/85">
                            Requires:{" "}
                            <span className="font-mono">
                              {perm.requires.join(", ")}
                            </span>
                          </p>
                        ) : null}
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
