"use client";

import {
  FolderPlus,
  MoreHorizontal,
  Pencil,
  Power,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Category } from "@/types/category";

interface CategoryActionsMenuProps {
  category: Category;
  canCreate?: boolean;
  canUpdate?: boolean;
  canDelete?: boolean;
  onEdit: (category: Category) => void;
  onAddSubcategory?: (parentId: string) => void;
  onToggleStatus: (category: Category) => void;
  onDelete: (category: Category) => void;
}

export function CategoryActionsMenu({
  category,
  canCreate = false,
  canUpdate = false,
  canDelete = false,
  onEdit,
  onAddSubcategory,
  onToggleStatus,
  onDelete,
}: CategoryActionsMenuProps) {
  const isSubcategory = Boolean(category.parentId);
  const entityLabel = isSubcategory ? "subcategory" : "category";
  const showAddSub = canCreate && !isSubcategory && Boolean(onAddSubcategory);

  if (!canUpdate && !showAddSub && !canDelete) {
    return null;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Actions for ${category.name}`}
            className="cursor-pointer"
          >
            <MoreHorizontal className="size-4" aria-hidden="true" />
          </Button>
        }
      />

      <DropdownMenuContent align="end">
        {canUpdate ? (
          <DropdownMenuItem onClick={() => onEdit(category)}>
            <Pencil
              className="size-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            Edit {entityLabel}
          </DropdownMenuItem>
        ) : null}

        {showAddSub && onAddSubcategory ? (
          <DropdownMenuItem onClick={() => onAddSubcategory(category.id)}>
            <FolderPlus
              className="size-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            Add subcategory
          </DropdownMenuItem>
        ) : null}

        {canUpdate ? (
          <DropdownMenuItem onClick={() => onToggleStatus(category)}>
            <Power
              className="size-3.5 text-muted-foreground"
              aria-hidden="true"
            />
            {category.isActive ? "Deactivate" : "Activate"}
          </DropdownMenuItem>
        ) : null}

        {canDelete ? (
          <>
            {canUpdate || showAddSub ? <DropdownMenuSeparator /> : null}
            <DropdownMenuItem
              variant="destructive"
              onClick={() => onDelete(category)}
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
              Delete {entityLabel}
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
