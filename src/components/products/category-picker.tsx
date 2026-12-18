"use client";

import { useMemo, useState } from "react";
import { Check, ChevronDown, CornerDownRight, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { Category } from "@/types/category";
import type { ProductAssignedCategory } from "@/types/product";

export interface CategoryLookupMeta {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  parentName: string | null;
  isActive: boolean;
}

export function buildCategoryLookupMap(
  roots: Category[],
  fallbackAssigned: ProductAssignedCategory[] = []
): Map<string, CategoryLookupMeta> {
  const map = new Map<string, CategoryLookupMeta>();

  for (const fallback of fallbackAssigned) {
    map.set(fallback.id, {
      id: fallback.id,
      name: fallback.name,
      slug: fallback.slug,
      parentId: fallback.parentId ?? null,
      parentName: null,
      isActive: fallback.isActive,
    });
  }

  for (const root of roots) {
    map.set(root.id, {
      id: root.id,
      name: root.name,
      slug: root.slug,
      parentId: null,
      parentName: null,
      isActive: root.isActive,
    });

    for (const sub of root.subcategories ?? []) {
      map.set(sub.id, {
        id: sub.id,
        name: sub.name,
        slug: sub.slug,
        parentId: root.id,
        parentName: root.name,
        isActive: sub.isActive,
      });
    }
  }

  // Backfill parentName for any fallback entry whose parent is now known
  for (const entry of map.values()) {
    if (entry.parentId && !entry.parentName) {
      entry.parentName = map.get(entry.parentId)?.name ?? null;
    }
  }

  return map;
}

function CategoryNodeLabel({
  node,
  isChild,
}: {
  node: Category;
  isChild: boolean;
}) {
  return (
    <>
      {isChild ? (
        <CornerDownRight
          className="size-3 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
      ) : null}
      <span
        className={cn(
          "truncate",
          !isChild && "font-medium text-foreground"
        )}
      >
        {node.name}
      </span>
      {!node.isActive ? (
        <span className="shrink-0 text-[0.65rem] text-muted-foreground">
          (Inactive)
        </span>
      ) : null}
    </>
  );
}

interface CategoryMultiSelectProps {
  id?: string;
  roots: Category[];
  fallbackAssigned?: ProductAssignedCategory[];
  categoryIds: string[];
  primaryCategoryId: string | null;
  disabled?: boolean;
  isLoading?: boolean;
  hasCategoriesReadPermission?: boolean;
  hasError?: boolean;
  onChange: (next: {
    categoryIds: string[];
    primaryCategoryId: string | null;
  }) => void;
}

export function CategoryMultiSelect({
  id = "product-categories",
  roots,
  fallbackAssigned = [],
  categoryIds,
  primaryCategoryId,
  disabled = false,
  isLoading = false,
  hasCategoriesReadPermission = true,
  hasError = false,
  onChange,
}: CategoryMultiSelectProps) {
  const [open, setOpen] = useState(false);

  const lookupMap = useMemo(
    () => buildCategoryLookupMap(roots, fallbackAssigned),
    [roots, fallbackAssigned]
  );

  const selectedSet = useMemo(() => new Set(categoryIds), [categoryIds]);

  const resolvedPrimaryId =
    categoryIds.length === 0
      ? null
      : primaryCategoryId && selectedSet.has(primaryCategoryId)
        ? primaryCategoryId
        : categoryIds[0];

  const orderedSelectedNames = useMemo(() => {
    const orderedIds = resolvedPrimaryId
      ? [
          resolvedPrimaryId,
          ...categoryIds.filter((catId) => catId !== resolvedPrimaryId),
        ]
      : categoryIds;

    return orderedIds
      .map((catId) => lookupMap.get(catId)?.name)
      .filter((name): name is string => Boolean(name));
  }, [categoryIds, lookupMap, resolvedPrimaryId]);

  const handleToggle = (catId: string) => {
    if (disabled) return;
    if (selectedSet.has(catId)) {
      const nextIds = categoryIds.filter((idItem) => idItem !== catId);
      const nextPrimary =
        catId === resolvedPrimaryId ? (nextIds[0] ?? null) : resolvedPrimaryId;
      onChange({ categoryIds: nextIds, primaryCategoryId: nextPrimary });
    } else {
      const nextIds = [...categoryIds, catId];
      const nextPrimary = resolvedPrimaryId ?? catId;
      onChange({ categoryIds: nextIds, primaryCategoryId: nextPrimary });
    }
  };

  const handleMakePrimary = (catId: string) => {
    if (disabled) return;
    const nextIds = selectedSet.has(catId) ? categoryIds : [...categoryIds, catId];
    onChange({ categoryIds: nextIds, primaryCategoryId: catId });
  };

  const handleClearAll = () => {
    if (disabled) return;
    onChange({ categoryIds: [], primaryCategoryId: null });
  };

  const triggerLabel =
    categoryIds.length === 0
      ? "Unassigned (Draft only)"
      : orderedSelectedNames.length > 0
        ? orderedSelectedNames.join(", ")
        : `${categoryIds.length} ${
            categoryIds.length === 1 ? "category" : "categories"
          } selected`;

  return (
    <div className="space-y-1.5">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <button
              id={id}
              type="button"
              disabled={disabled || !hasCategoriesReadPermission}
              data-invalid={hasError ? "true" : undefined}
              aria-expanded={open}
              className={cn(
                "flex h-9 w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-lg border border-input bg-card px-3 text-left text-sm shadow-[var(--shadow-xs)] transition-colors outline-none hover:border-border-strong focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60 data-[invalid=true]:border-destructive data-[invalid=true]:ring-3 data-[invalid=true]:ring-destructive/20",
                categoryIds.length === 0
                  ? "text-muted-foreground"
                  : "text-foreground"
              )}
            >
              <span className="truncate">{triggerLabel}</span>
              <ChevronDown
                className="size-4 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
            </button>
          }
        />

        <PopoverContent
          align="start"
          className="w-[min(22rem,calc(100vw-2rem))] gap-0 p-0"
        >
          <div className="max-h-64 overflow-y-auto p-1.5">
            {isLoading ? (
              <p className="px-3 py-6 text-center text-xs text-muted-foreground">
                Loading categories...
              </p>
            ) : roots.length === 0 ? (
              <p className="px-3 py-6 text-center text-xs text-muted-foreground">
                No categories available.
              </p>
            ) : (
              <div className="space-y-1">
                {roots.map((root) => {
                  const subcategories = root.subcategories ?? [];
                  const renderRow = (node: Category, isChild: boolean) => {
                    const checked = selectedSet.has(node.id);
                    const isPrimary = resolvedPrimaryId === node.id;

                    return (
                      <div
                        key={node.id}
                        className={cn(
                          "flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-xs transition-colors hover:bg-muted/60",
                          checked && "bg-muted/40",
                          isChild && "pl-6"
                        )}
                      >
                        <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-2">
                          <Checkbox
                            checked={checked}
                            onCheckedChange={() => handleToggle(node.id)}
                            aria-label={`Assign category ${node.name}`}
                          />
                          <CategoryNodeLabel node={node} isChild={isChild} />
                        </label>

                        {checked ? (
                          isPrimary ? (
                            <Badge
                              variant="brand"
                              className="shrink-0 gap-1 px-1.5 py-0 text-[0.62rem]"
                            >
                              <Star
                                className="size-2.5 fill-brand text-brand"
                                aria-hidden="true"
                              />
                              Primary
                            </Badge>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleMakePrimary(node.id)}
                              aria-label={`Set ${node.name} as primary category`}
                              className="shrink-0 cursor-pointer rounded px-1.5 py-0.5 text-[0.65rem] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                            >
                              Set primary
                            </button>
                          )
                        ) : null}
                      </div>
                    );
                  };

                  return (
                    <div key={root.id} className="space-y-0.5">
                      {renderRow(root, false)}
                      {subcategories.map((sub) => renderRow(sub, true))}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-border px-2.5 py-2">
            <span className="text-[0.7rem] tabular-nums text-muted-foreground">
              {categoryIds.length} selected
            </span>
            <div className="flex items-center gap-1.5">
              {categoryIds.length > 0 ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleClearAll}
                  className="h-7 cursor-pointer px-2 text-xs text-muted-foreground hover:text-foreground"
                >
                  Clear all
                </Button>
              ) : null}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setOpen(false)}
                className="h-7 cursor-pointer px-2.5 text-xs"
              >
                Done
              </Button>
            </div>
          </div>
        </PopoverContent>
      </Popover>

      {!hasCategoriesReadPermission ? (
        <p className="text-[0.72rem] text-muted-foreground">
          Category lookup requires <span className="font-mono">categories:read</span>{" "}
          permission.
        </p>
      ) : null}
    </div>
  );
}

interface CategoryFilterSelectProps {
  roots: Category[];
  value: string;
  onChange: (categoryId: string) => void;
  disabled?: boolean;
}

export function CategoryFilterSelect({
  roots,
  value,
  onChange,
  disabled = false,
}: CategoryFilterSelectProps) {
  const [open, setOpen] = useState(false);

  const lookupMap = useMemo(() => buildCategoryLookupMap(roots), [roots]);
  const activeMeta = value ? lookupMap.get(value) : null;
  const triggerLabel = activeMeta
    ? activeMeta.parentName
      ? `${activeMeta.parentName} › ${activeMeta.name}`
      : activeMeta.name
    : "All categories";

  const handleSelect = (nextValue: string) => {
    onChange(nextValue);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <button
            type="button"
            disabled={disabled}
            aria-label="Filter by category"
            aria-expanded={open}
            className={cn(
              "flex h-9 w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-lg border border-input bg-card px-3 text-left text-sm shadow-[var(--shadow-xs)] transition-colors outline-none hover:border-border-strong focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60",
              !value ? "text-foreground" : "font-medium text-foreground"
            )}
          >
            <span className="truncate">{triggerLabel}</span>
            <ChevronDown
              className="size-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />
          </button>
        }
      />

      <PopoverContent
        align="start"
        className="w-[min(20rem,calc(100vw-2rem))] gap-0 p-0"
      >
        <div className="max-h-64 overflow-y-auto p-1.5">
          <button
            type="button"
            onClick={() => handleSelect("")}
            className={cn(
              "flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors hover:bg-muted/60",
              value === "" && "bg-muted font-medium text-foreground"
            )}
          >
            <span>All categories</span>
            {value === "" ? (
              <Check className="size-3.5 text-brand" aria-hidden="true" />
            ) : null}
          </button>

          {roots.length === 0 ? (
            <p className="px-3 py-5 text-center text-xs text-muted-foreground">
              No categories available.
            </p>
          ) : (
            <div className="mt-1 space-y-0.5">
              {roots.map((root) => {
                const subcategories = root.subcategories ?? [];
                const renderOption = (node: Category, isChild: boolean) => {
                  const selected = value === node.id;
                  return (
                    <button
                      key={node.id}
                      type="button"
                      onClick={() => handleSelect(node.id)}
                      className={cn(
                        "flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-xs transition-colors hover:bg-muted/60",
                        selected && "bg-muted font-medium text-foreground",
                        isChild && "pl-6"
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-1.5">
                        <CategoryNodeLabel node={node} isChild={isChild} />
                      </span>
                      {selected ? (
                        <Check
                          className="size-3.5 shrink-0 text-brand"
                          aria-hidden="true"
                        />
                      ) : null}
                    </button>
                  );
                };

                return (
                  <div key={root.id} className="space-y-0.5">
                    {renderOption(root, false)}
                    {subcategories.map((sub) => renderOption(sub, true))}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
