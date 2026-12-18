"use client";

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  FileText,
  Plus,
  Trash2,
} from "lucide-react";
import {
  Controller,
  useFieldArray,
  useWatch,
  type Control,
  type FieldErrors,
  type UseFormRegister,
} from "react-hook-form";
import { FormField } from "@/components/common/form-field";
import { RichTextEditor } from "@/components/common/rich-text-editor";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  MAX_PRODUCT_SECTION_CONTENT_LENGTH,
  MAX_PRODUCT_SECTION_HEADING_LENGTH,
  RECOMMENDED_MAX_PRODUCT_SECTION_HTML_BYTES,
  type ProductFormValues,
} from "@/lib/products/schemas";
import { countWordsFromPlainText, extractPlainTextFromHtml } from "@/lib/rich-text";
import { cn } from "@/lib/utils";

const QUICK_SECTION_HEADINGS = [
  "Description",
  "Benefits",
  "How to use?",
  "Best day to wear",
  "Product Specification",
  "Care Instructions",
  "Disclaimer",
] as const;

interface ProductSectionsSectionProps {
  control: Control<ProductFormValues>;
  register: UseFormRegister<ProductFormValues>;
  errors: FieldErrors<ProductFormValues>;
  canEdit: boolean;
}

export function ProductSectionsSection({
  control,
  register,
  errors,
  canEdit,
}: ProductSectionsSectionProps) {
  const { fields, append, remove, move } = useFieldArray({
    control,
    name: "sections",
    keyName: "fieldKey",
  });

  const watchedSections = useWatch({ control, name: "sections" }) ?? [];

  // Track keys present on initial mount so newly added sections auto-expand cleanly.
  const [initialFieldKeys] = useState<ReadonlySet<string>>(
    () => new Set(fields.map((f) => f.fieldKey))
  );

  const [expandedOverrides, setExpandedOverrides] = useState<
    Record<string, boolean>
  >({});

  const isSectionExpanded = (
    fieldKey: string,
    index: number,
    hasRowError: boolean
  ): boolean => {
    if (hasRowError) return true;
    if (expandedOverrides[fieldKey] !== undefined) {
      return expandedOverrides[fieldKey];
    }
    if (!initialFieldKeys.has(fieldKey)) {
      return true;
    }
    return index === 0;
  };

  const toggleSection = (
    fieldKey: string,
    index: number,
    hasRowError: boolean
  ) => {
    const current = isSectionExpanded(fieldKey, index, hasRowError);
    setExpandedOverrides((prev) => ({
      ...prev,
      [fieldKey]: !current,
    }));
  };

  const setAllExpanded = (expanded: boolean) => {
    const next: Record<string, boolean> = {};
    for (const field of fields) {
      next[field.fieldKey] = expanded;
    }
    setExpandedOverrides(next);
  };

  const existingHeadings = new Set(
    watchedSections.map((s) => (s?.heading ?? "").trim().toLowerCase())
  );

  const handleAddSection = (heading = "") => {
    append({ heading, content: "" });
  };

  return (
    <Card>
      <CardHeader>
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle>Product detail sections</CardTitle>
            <Badge variant="muted" className="tabular-nums text-[0.68rem]">
              {fields.length} {fields.length === 1 ? "section" : "sections"}
            </Badge>
          </div>
          <CardDescription>
            Add unlimited rich-text sections shown on the product page (such as
            description, benefits, how to use, product specification, care
            instructions, or disclaimer). Reorder anytime.
          </CardDescription>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {fields.length > 1 ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                const anyCollapsed = fields.some(
                  (f, idx) =>
                    !isSectionExpanded(
                      f.fieldKey,
                      idx,
                      Boolean(errors.sections?.[idx])
                    )
                );
                setAllExpanded(anyCollapsed);
              }}
              className="cursor-pointer text-xs text-muted-foreground"
            >
              {fields.some(
                (f, idx) =>
                  !isSectionExpanded(
                    f.fieldKey,
                    idx,
                    Boolean(errors.sections?.[idx])
                  )
              )
                ? "Expand all"
                : "Collapse all"}
            </Button>
          ) : null}

          {canEdit ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => handleAddSection("")}
              className="cursor-pointer"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              Add section
            </Button>
          ) : null}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {canEdit ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs text-muted-foreground">
              Suggested headings:
            </span>
            {QUICK_SECTION_HEADINGS.map((preset) => {
              const alreadyAdded = existingHeadings.has(preset.toLowerCase());
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleAddSection(preset)}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    alreadyAdded
                      ? "border-border bg-muted/50 text-muted-foreground hover:bg-muted"
                      : "border-border bg-card text-foreground hover:border-brand/50 hover:bg-brand-muted/30"
                  )}
                >
                  <Plus className="size-3 text-brand" aria-hidden="true" />
                  {preset}
                </button>
              );
            })}
          </div>
        ) : null}

        {fields.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/20 px-4 py-8 text-center">
            <FileText
              className="size-5 text-muted-foreground/70"
              aria-hidden="true"
            />
            <p className="text-xs font-medium text-foreground">
              {canEdit
                ? "No product detail sections added yet"
                : "No detail sections recorded for this product"}
            </p>
            <p className="max-w-md text-xs text-muted-foreground">
              {canEdit
                ? "Click Add section or choose a suggested heading above to create structured rich-text content with lists, links, and tables."
                : "Detail sections are optional and can be added by admins with edit permission."}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {fields.map((field, index) => {
              const rowValues = watchedSections[index];
              const rowErrors = errors.sections?.[index];
              const hasRowError = Boolean(
                rowErrors?.heading || rowErrors?.content
              );
              const expanded = isSectionExpanded(
                field.fieldKey,
                index,
                hasRowError
              );
              const headingLabel =
                rowValues?.heading?.trim() || `Untitled section ${index + 1}`;
              const wordCount = countWordsFromPlainText(
                extractPlainTextFromHtml(rowValues?.content ?? "")
              );

              return (
                <div
                  key={field.fieldKey}
                  className={cn(
                    "overflow-hidden rounded-xl border bg-card transition-colors",
                    hasRowError ? "border-destructive/50" : "border-border"
                  )}
                >
                  {/* Section Card Header Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-muted/25 px-3.5 py-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        toggleSection(field.fieldKey, index, hasRowError)
                      }
                      aria-expanded={expanded}
                      aria-label={`${expanded ? "Collapse" : "Expand"} section ${index + 1}: ${headingLabel}`}
                      className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                    >
                      {expanded ? (
                        <ChevronDown
                          className="size-4 shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                      ) : (
                        <ChevronRight
                          className="size-4 shrink-0 text-muted-foreground"
                          aria-hidden="true"
                        />
                      )}
                      <Badge
                        variant="secondary"
                        className="px-1.5 py-0 font-mono text-[0.65rem] tabular-nums"
                      >
                        #{index + 1}
                      </Badge>
                      <span className="truncate text-xs font-semibold text-foreground sm:text-sm">
                        {headingLabel}
                      </span>
                      <span className="hidden text-[0.7rem] tabular-nums text-muted-foreground sm:inline">
                        · {wordCount} {wordCount === 1 ? "word" : "words"}
                      </span>
                      {hasRowError ? (
                        <Badge
                          variant="destructive"
                          className="px-1.5 py-0 text-[0.65rem]"
                        >
                          Needs fix
                        </Badge>
                      ) : null}
                    </button>

                    {canEdit ? (
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          disabled={index === 0}
                          onClick={() => move(index, index - 1)}
                          aria-label={`Move section ${index + 1} up`}
                          title="Move section up"
                          className="cursor-pointer"
                        >
                          <ArrowUp className="size-3.5" aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          disabled={index === fields.length - 1}
                          onClick={() => move(index, index + 1)}
                          aria-label={`Move section ${index + 1} down`}
                          title="Move section down"
                          className="cursor-pointer"
                        >
                          <ArrowDown className="size-3.5" aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => remove(index)}
                          aria-label={`Delete section ${index + 1}: ${headingLabel}`}
                          title="Delete section"
                          className="cursor-pointer text-destructive hover:bg-destructive-muted hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    ) : null}
                  </div>

                  {/* Section Editable Body */}
                  {expanded ? (
                    <div className="space-y-4 border-t border-border p-4">
                      <FormField
                        label="Section heading"
                        htmlFor={`product-section-${index}-heading`}
                        required
                        meta={`${(rowValues?.heading ?? "").trim().length}/${MAX_PRODUCT_SECTION_HEADING_LENGTH}`}
                        error={rowErrors?.heading?.message}
                      >
                        <Input
                          id={`product-section-${index}-heading`}
                          disabled={!canEdit}
                          maxLength={MAX_PRODUCT_SECTION_HEADING_LENGTH}
                          placeholder="e.g. Benefits, How to use?, or Product Specification"
                          aria-invalid={Boolean(rowErrors?.heading)}
                          {...register(`sections.${index}.heading`)}
                        />
                      </FormField>

                      <Controller
                        control={control}
                        name={`sections.${index}.content`}
                        render={({ field: contentField }) => (
                          <FormField
                            label="Section content"
                            htmlFor={`product-section-${index}-content`}
                            required
                            hint="Format headings, bullet points, links, or specification tables cleanly."
                            error={rowErrors?.content?.message}
                          >
                            <div id={`product-section-${index}-content`}>
                              <RichTextEditor
                                value={contentField.value ?? ""}
                                onChange={contentField.onChange}
                                disabled={!canEdit}
                                placeholder="Write formatted product details, bullet highlights, or specification tables..."
                                ariaLabel={`Content for section ${index + 1}: ${headingLabel}`}
                                minHeightClassName="min-h-[200px]"
                                minCharsToPublish={1}
                                maxContentLength={
                                  MAX_PRODUCT_SECTION_CONTENT_LENGTH
                                }
                                recommendedMaxJsonBytes={
                                  RECOMMENDED_MAX_PRODUCT_SECTION_HTML_BYTES
                                }
                                hasError={Boolean(rowErrors?.content)}
                              />
                            </div>
                          </FormField>
                        )}
                      />
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
