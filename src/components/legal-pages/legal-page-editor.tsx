"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  FilePenLine,
  Globe,
  Loader2,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { AccessDenied } from "@/components/auth/access-denied";
import { CopyButton } from "@/components/common/copy-button";
import { ErrorState } from "@/components/common/error-state";
import { FormField } from "@/components/common/form-field";
import { PageHeader } from "@/components/common/page-header";
import { LegalPageStatusBadge } from "@/components/legal-pages/legal-page-badges";
import { DeleteLegalPageDialog } from "@/components/legal-pages/legal-page-dialogs";
import { LegalPagePreviewModal } from "@/components/legal-pages/legal-page-preview-modal";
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
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import {
  useCreateLegalPageMutation,
  useLegalPageDetailQuery,
  useUpdateLegalPageMutation,
  useUpdateLegalPageStatusMutation,
} from "@/hooks/use-legal-pages";
import { ApiError } from "@/lib/api/error";
import { formatDateTime, slugifyText } from "@/lib/format";
import { applyApiValidationErrors, zodResolver } from "@/lib/forms/zod";
import {
  LEGAL_SLUG_REGEX,
  MAX_LEGAL_CONTENT_LENGTH,
  MIN_PUBLISHED_PLAIN_TEXT_LENGTH,
  RECOMMENDED_MAX_JSON_BYTES,
  buildCreateLegalPagePayload,
  buildUpdateLegalPagePayload,
  extractPlainTextFromHtml,
  getLegalPageFormDefaults,
  legalPageFormSchema,
  type LegalPageFormValues,
} from "@/lib/legal-pages/schemas";
import type { LegalPageDetail, LegalPageStatus } from "@/types/legal-page";

function EditorSkeleton() {
  return (
    <div className="space-y-6" aria-label="Loading legal page editor">
      <Skeleton className="h-5 w-32" />
      <div className="flex items-center justify-between gap-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-9 w-28" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Skeleton className="h-[520px] w-full rounded-xl" />
        <Skeleton className="h-[420px] w-full rounded-xl" />
      </div>
    </div>
  );
}

function LegalPageEditorForm({
  mode,
  initialPage,
  canUpdate,
  canPublish,
  canDelete,
}: {
  mode: "create" | "edit";
  initialPage: LegalPageDetail | null;
  canUpdate: boolean;
  canPublish: boolean;
  canDelete: boolean;
}) {
  const router = useRouter();
  const isEditing = mode === "edit" && initialPage !== null;
  const isFormReadOnly = isEditing && !canUpdate;

  const [slugLockedToManual, setSlugLockedToManual] = useState(
    Boolean(initialPage?.slug)
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const createMutation = useCreateLegalPageMutation();
  const updateMutation = useUpdateLegalPageMutation();
  const statusMutation = useUpdateLegalPageStatusMutation();

  const {
    register,
    control,
    setValue,
    setError,
    getValues,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<LegalPageFormValues>({
    resolver: zodResolver(legalPageFormSchema),
    defaultValues: getLegalPageFormDefaults(initialPage),
  });

  const watchedTitle = useWatch({ control, name: "title" }) ?? "";
  const watchedSlug = useWatch({ control, name: "slug" }) ?? "";
  const watchedSummary = useWatch({ control, name: "summary" }) ?? "";
  const watchedContent = useWatch({ control, name: "content" }) ?? "";
  const watchedStatus = useWatch({ control, name: "status" }) ?? "draft";
  const watchedSeoTitle = useWatch({ control, name: "seoTitle" }) ?? "";
  const watchedSeoDescription =
    useWatch({ control, name: "seoDescription" }) ?? "";

  const isBusy =
    isSubmitting ||
    createMutation.isPending ||
    updateMutation.isPending ||
    statusMutation.isPending;

  const computedSlug =
    watchedSlug.trim().toLowerCase() || slugifyText(watchedTitle) || "page-slug";
  const readableLength = extractPlainTextFromHtml(watchedContent).length;
  const hasValidTitle = watchedTitle.trim().length > 0;
  const hasValidSlug =
    watchedSlug.trim() === ""
      ? slugifyText(watchedTitle).length > 0
      : LEGAL_SLUG_REGEX.test(watchedSlug.trim().toLowerCase());
  const isPublishReady =
    hasValidTitle &&
    hasValidSlug &&
    readableLength >= MIN_PUBLISHED_PLAIN_TEXT_LENGTH;

  const pendingUpdatePayload = initialPage
    ? buildUpdateLegalPagePayload(
        {
          title: watchedTitle,
          slug: watchedSlug,
          summary: watchedSummary,
          content: watchedContent,
          status: watchedStatus,
          sortOrder: getValues("sortOrder") ?? "0",
          seoTitle: watchedSeoTitle,
          seoDescription: watchedSeoDescription,
        },
        initialPage
      )
    : null;

  const handleApiError = (error: unknown) => {
    if (error instanceof ApiError) {
      if (error.code === "LEGAL_PAGE_SLUG_EXISTS") {
        setError("slug", {
          type: "server",
          message: error.message,
        });
        return;
      }
      if (error.code === "PUBLISH_VALIDATION_FAILED") {
        setError("content", {
          type: "server",
          message: error.message,
        });
        setFormError(error.message);
        return;
      }
      const mapped = applyApiValidationErrors(error, setError);
      if (!mapped) {
        setFormError(error.message);
      }
      return;
    }
    setFormError("Unable to save legal page right now. Please try again.");
  };

  const submitWithTargetStatus = async (targetStatus?: LegalPageStatus) => {
    setFormError(null);

    if (targetStatus) {
      setValue("status", targetStatus, { shouldDirty: true });
    }

    const isValid = await trigger();
    if (!isValid) {
      return;
    }

    const values = getValues();
    const resolvedValues: LegalPageFormValues = targetStatus
      ? { ...values, status: targetStatus }
      : values;

    try {
      if (!isEditing) {
        const created = await createMutation.mutateAsync(
          buildCreateLegalPagePayload(resolvedValues)
        );
        router.push(`/legal-pages/${created.id}`);
        return;
      }

      // If admin only has legal:publish (without legal:update) and is changing status:
      if (!canUpdate && canPublish && targetStatus) {
        await statusMutation.mutateAsync({
          id: initialPage.id,
          status: targetStatus,
        });
        return;
      }

      const payload = buildUpdateLegalPagePayload(resolvedValues, initialPage);
      if (!payload) {
        return;
      }

      const updated = await updateMutation.mutateAsync({
        id: initialPage.id,
        input: payload,
      });

      setValue("title", updated.title);
      setValue("slug", updated.slug);
      setValue("summary", updated.summary ?? "");
      setValue("content", updated.content ?? "");
      setValue("status", updated.status);
      setValue("sortOrder", String(updated.sortOrder));
      setValue("seoTitle", updated.seoTitle ?? "");
      setValue("seoDescription", updated.seoDescription ?? "");
    } catch (error: unknown) {
      handleApiError(error);
    }
  };

  const displaySeoTitle =
    watchedSeoTitle.trim() || watchedTitle.trim() || "Untitled Legal Page";
  const displaySeoDesc =
    watchedSeoDescription.trim() ||
    watchedSummary.trim() ||
    "Storefront legal & policy document on Japaika.";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/legal-pages"
          className="inline-flex items-center gap-1.5 rounded-md text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Back to Legal Pages
        </Link>

        {isEditing ? (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <span>Path:</span>
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[0.7rem] text-foreground">
              /legal/{initialPage.slug}
            </code>
            <CopyButton
              value={`/legal/${initialPage.slug}`}
              ariaLabel="Copy legal page path"
              toastMessage={`Copied "/legal/${initialPage.slug}"`}
            />
          </div>
        ) : null}
      </div>

      <PageHeader
        title={isEditing ? initialPage.title : "New legal page"}
        description={
          isEditing
            ? "Edit document content, storefront URL slug, display order, and publish state."
            : "Author a new legal or compliance page from a blank rich-text canvas."
        }
        badge={
          <div className="flex flex-wrap items-center gap-1.5">
            <LegalPageStatusBadge status={watchedStatus} />
            {isFormReadOnly ? (
              <Badge variant="outline" className="gap-1 text-muted-foreground">
                <ShieldCheck className="size-3" aria-hidden="true" />
                Read-only document
              </Badge>
            ) : null}
          </div>
        }
        actions={
          <Button
            type="button"
            variant="outline"
            onClick={() => setPreviewOpen(true)}
            className="h-9 cursor-pointer"
          >
            <Eye className="size-4" aria-hidden="true" />
            Preview
          </Button>
        }
      />

      {formError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive-muted px-4 py-3 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{formError}</span>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* Main Document Column */}
        <div className="space-y-6">
          <Card>
            <CardHeader className="border-b border-border py-3.5">
              <div>
                <CardTitle>Document metadata</CardTitle>
                <CardDescription>
                  Title, public storefront slug, and optional short summary.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 py-5">
              <FormField
                htmlFor="legal-page-title"
                label="Page title"
                required
                error={errors.title?.message}
              >
                <Input
                  id="legal-page-title"
                  type="text"
                  placeholder="e.g., Privacy Policy"
                  disabled={isBusy || isFormReadOnly}
                  aria-invalid={Boolean(errors.title)}
                  {...register("title", {
                    onChange: (event) => {
                      if (!isEditing && !slugLockedToManual) {
                        setValue("slug", slugifyText(event.target.value), {
                          shouldValidate: false,
                        });
                      }
                    },
                  })}
                />
              </FormField>

              <FormField
                htmlFor="legal-page-slug"
                label="URL slug"
                error={errors.slug?.message}
                hint={`Storefront route: /legal/${computedSlug}`}
              >
                <div className="flex items-center gap-2">
                  <Input
                    id="legal-page-slug"
                    type="text"
                    placeholder="e.g., privacy-policy"
                    disabled={isBusy || isFormReadOnly}
                    aria-invalid={Boolean(errors.slug)}
                    className="font-mono text-xs"
                    {...register("slug", {
                      onChange: () => setSlugLockedToManual(true),
                    })}
                  />
                  {!isFormReadOnly ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isBusy || !watchedTitle.trim()}
                      onClick={() => {
                        setSlugLockedToManual(false);
                        setValue("slug", slugifyText(watchedTitle), {
                          shouldDirty: true,
                          shouldValidate: true,
                        });
                      }}
                      title="Regenerate slug from title"
                      className="h-9 shrink-0 cursor-pointer gap-1.5 text-xs"
                    >
                      <RefreshCw className="size-3.5" aria-hidden="true" />
                      Sync
                    </Button>
                  ) : null}
                </div>
              </FormField>

              <FormField
                htmlFor="legal-page-summary"
                label="Summary / excerpt (optional)"
                error={errors.summary?.message}
                hint={`${watchedSummary.trim().length} / 320 characters. Shown below the page heading and in admin listings.`}
              >
                <Textarea
                  id="legal-page-summary"
                  rows={2}
                  placeholder="Brief overview of what this policy covers..."
                  disabled={isBusy || isFormReadOnly}
                  aria-invalid={Boolean(errors.summary)}
                  {...register("summary")}
                />
              </FormField>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-border py-3.5">
              <div>
                <CardTitle>Document content</CardTitle>
                <CardDescription>
                  Use the formatting toolbar to create headings, lists, links,
                  tables, and callouts — clean HTML is generated automatically.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-2 py-5">
              <Controller
                control={control}
                name="content"
                render={({ field }) => (
                  <RichTextEditor
                    value={field.value}
                    onChange={field.onChange}
                    disabled={isBusy || isFormReadOnly}
                    placeholder="Start writing your legal or policy document..."
                    ariaLabel="Legal page content editor"
                    minHeightClassName="min-h-[380px]"
                    minCharsToPublish={MIN_PUBLISHED_PLAIN_TEXT_LENGTH}
                    maxContentLength={MAX_LEGAL_CONTENT_LENGTH}
                    recommendedMaxJsonBytes={RECOMMENDED_MAX_JSON_BYTES}
                    hasError={Boolean(errors.content)}
                    describedBy={
                      errors.content ? "legal-content-error" : undefined
                    }
                  />
                )}
              />
              {errors.content?.message ? (
                <p
                  id="legal-content-error"
                  role="alert"
                  className="text-xs font-medium text-destructive"
                >
                  {errors.content.message}
                </p>
              ) : null}
            </CardContent>
          </Card>
        </div>

        {/* Sticky Sidebar Column */}
        <div className="space-y-6 lg:sticky lg:top-20 lg:self-start">
          {/* Publishing & Workflow Card */}
          <Card>
            <CardHeader className="border-b border-border py-3.5">
              <div>
                <CardTitle>Publishing &amp; workflow</CardTitle>
                <CardDescription>
                  Draft pages stay hidden from storefront visitors.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 py-4">
              <div className="space-y-2 rounded-lg border border-border bg-muted/25 p-3 text-xs">
                <p className="font-semibold text-foreground">
                  Publish readiness
                </p>
                <ul className="space-y-1 text-muted-foreground">
                  <li className="flex items-center gap-2">
                    <CheckCircle2
                      className={
                        hasValidTitle
                          ? "size-3.5 text-success"
                          : "size-3.5 text-muted-foreground/50"
                      }
                      aria-hidden="true"
                    />
                    Valid page title
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2
                      className={
                        hasValidSlug
                          ? "size-3.5 text-success"
                          : "size-3.5 text-muted-foreground/50"
                      }
                      aria-hidden="true"
                    />
                    Clean lowercase URL slug
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2
                      className={
                        readableLength >= MIN_PUBLISHED_PLAIN_TEXT_LENGTH
                          ? "size-3.5 text-success"
                          : "size-3.5 text-muted-foreground/50"
                      }
                      aria-hidden="true"
                    />
                    At least {MIN_PUBLISHED_PLAIN_TEXT_LENGTH} readable chars (
                    {readableLength})
                  </li>
                </ul>
              </div>

              {isEditing && initialPage.publishedAt ? (
                <p className="text-xs tabular-nums text-muted-foreground">
                  Last published {formatDateTime(initialPage.publishedAt)}
                </p>
              ) : null}

              <div className="flex flex-col gap-2">
                {!isEditing ? (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={isBusy}
                      onClick={() => submitWithTargetStatus("draft")}
                      className="w-full cursor-pointer"
                    >
                      {isBusy && watchedStatus === "draft" ? (
                        <Loader2
                          className="size-4 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <Save className="size-4" aria-hidden="true" />
                      )}
                      Save as draft
                    </Button>

                    {canPublish ? (
                      <Button
                        type="button"
                        disabled={isBusy || !isPublishReady}
                        onClick={() => submitWithTargetStatus("published")}
                        className="w-full cursor-pointer"
                      >
                        {isBusy && watchedStatus === "published" ? (
                          <Loader2
                            className="size-4 animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <CheckCircle2
                            className="size-4"
                            aria-hidden="true"
                          />
                        )}
                        Publish page
                      </Button>
                    ) : (
                      <p className="text-[0.7rem] text-muted-foreground">
                        Publishing requires the{" "}
                        <code className="font-mono">legal:publish</code>{" "}
                        permission. You can save as a draft now.
                      </p>
                    )}
                  </>
                ) : (
                  <>
                    {canUpdate ? (
                      <Button
                        type="button"
                        disabled={isBusy || pendingUpdatePayload === null}
                        onClick={() => submitWithTargetStatus()}
                        className="w-full cursor-pointer"
                      >
                        {updateMutation.isPending ? (
                          <Loader2
                            className="size-4 animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <Save className="size-4" aria-hidden="true" />
                        )}
                        Save changes
                      </Button>
                    ) : null}

                    {canPublish ? (
                      initialPage.status === "draft" ? (
                        <Button
                          type="button"
                          variant={canUpdate ? "outline" : "default"}
                          disabled={isBusy || !isPublishReady}
                          onClick={() => submitWithTargetStatus("published")}
                          className="w-full cursor-pointer"
                        >
                          <CheckCircle2
                            className="size-4 text-success"
                            aria-hidden="true"
                          />
                          Publish live
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          variant="outline"
                          disabled={isBusy}
                          onClick={() => submitWithTargetStatus("draft")}
                          className="w-full cursor-pointer"
                        >
                          <FilePenLine
                            className="size-4 text-warning"
                            aria-hidden="true"
                          />
                          Move to draft
                        </Button>
                      )
                    ) : null}
                  </>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Display Ordering Card */}
          <Card>
            <CardHeader className="border-b border-border py-3.5">
              <div>
                <CardTitle>Display ordering</CardTitle>
                <CardDescription>
                  Control the default listing order for legal documents.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="py-4">
              <FormField
                htmlFor="legal-page-sort-order"
                label="Sort order"
                error={errors.sortOrder?.message}
                hint="Lower numbers appear first (-10000 to 100000)."
              >
                <Input
                  id="legal-page-sort-order"
                  type="number"
                  min={-10000}
                  max={100000}
                  disabled={isBusy || isFormReadOnly}
                  aria-invalid={Boolean(errors.sortOrder)}
                  className="tabular-nums"
                  {...register("sortOrder")}
                />
              </FormField>
            </CardContent>
          </Card>

          {/* SEO Metadata Card */}
          <Card>
            <CardHeader className="border-b border-border py-3.5">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Globe className="size-4 text-brand" aria-hidden="true" />
                  SEO metadata
                </CardTitle>
                <CardDescription>
                  Optional search title and description overrides.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 py-4">
              <FormField
                htmlFor="legal-page-seo-title"
                label="SEO title"
                error={errors.seoTitle?.message}
                hint={`${watchedSeoTitle.trim().length} / 160 characters`}
              >
                <Input
                  id="legal-page-seo-title"
                  type="text"
                  placeholder="Defaults to page title"
                  disabled={isBusy || isFormReadOnly}
                  aria-invalid={Boolean(errors.seoTitle)}
                  {...register("seoTitle")}
                />
              </FormField>

              <FormField
                htmlFor="legal-page-seo-description"
                label="SEO description"
                error={errors.seoDescription?.message}
                hint={`${watchedSeoDescription.trim().length} / 320 characters`}
              >
                <Textarea
                  id="legal-page-seo-description"
                  rows={2}
                  placeholder="Defaults to page summary"
                  disabled={isBusy || isFormReadOnly}
                  aria-invalid={Boolean(errors.seoDescription)}
                  {...register("seoDescription")}
                />
              </FormField>

              <div className="rounded-lg border border-border bg-muted/20 p-3">
                <p className="mb-1.5 text-[0.68rem] font-semibold uppercase tracking-wider text-muted-foreground">
                  Search snippet
                </p>
                <p className="truncate text-xs font-semibold text-info">
                  {displaySeoTitle} | Japaika
                </p>
                <p className="truncate font-mono text-[0.68rem] text-success">
                  https://japaika.com/legal/{computedSlug}
                </p>
                <p className="mt-0.5 line-clamp-2 text-[0.7rem] text-muted-foreground">
                  {displaySeoDesc}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Attribution & Danger Zone */}
          {isEditing ? (
            <Card>
              <CardHeader className="border-b border-border py-3.5">
                <CardTitle className="text-sm">Revision history</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 py-4 text-xs">
                <div className="space-y-1 text-muted-foreground">
                  <p>
                    Created:{" "}
                    <span className="tabular-nums text-foreground">
                      {formatDateTime(initialPage.createdAt, "—")}
                    </span>
                    {initialPage.createdByAdmin
                      ? ` by ${
                          initialPage.createdByAdmin.fullName ||
                          initialPage.createdByAdmin.email
                        }`
                      : ""}
                  </p>
                  <p>
                    Updated:{" "}
                    <span className="tabular-nums text-foreground">
                      {formatDateTime(initialPage.updatedAt, "—")}
                    </span>
                    {initialPage.updatedByAdmin
                      ? ` by ${
                          initialPage.updatedByAdmin.fullName ||
                          initialPage.updatedByAdmin.email
                        }`
                      : ""}
                  </p>
                </div>

                {canDelete ? (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isBusy}
                    onClick={() => setDeleteDialogOpen(true)}
                    className="w-full cursor-pointer border-destructive/35 text-destructive hover:bg-destructive-muted/40 hover:text-destructive"
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                    Delete legal page
                  </Button>
                ) : null}
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>

      <LegalPagePreviewModal
        open={previewOpen}
        draftPreview={{
          id: initialPage?.id,
          title: watchedTitle,
          slug: computedSlug,
          summary: watchedSummary.trim() || null,
          content: watchedContent,
          status: watchedStatus,
          seoTitle: watchedSeoTitle.trim() || null,
          seoDescription: watchedSeoDescription.trim() || null,
          publishedAt: initialPage?.publishedAt ?? null,
          updatedAt: initialPage?.updatedAt ?? null,
        }}
        onClose={() => setPreviewOpen(false)}
      />

      {isEditing ? (
        <DeleteLegalPageDialog
          page={deleteDialogOpen ? initialPage : null}
          onClose={() => setDeleteDialogOpen(false)}
          onDeleted={() => router.push("/legal-pages")}
        />
      ) : null}
    </div>
  );
}

export function LegalPageEditor({
  mode,
  pageId,
}: {
  mode: "create" | "edit";
  pageId?: string;
}) {
  const { hasPermission } = useAuth();
  const canRead = hasPermission("legal:read");
  const canCreate = hasPermission("legal:create");
  const canUpdate = hasPermission("legal:update");
  const canPublish = hasPermission("legal:publish");
  const canDelete = hasPermission("legal:delete");

  const isEditing = mode === "edit";
  const detailQuery = useLegalPageDetailQuery(
    pageId ?? "",
    isEditing && Boolean(pageId) && canRead
  );

  if (!isEditing && !canCreate) {
    return (
      <AccessDenied
        title="Create legal page restricted"
        description="You need the legal:create permission to author new storefront legal pages."
        requiredPermissions={["legal:create"]}
      />
    );
  }

  if (isEditing && !canRead) {
    return (
      <AccessDenied
        title="Legal page access restricted"
        description="You need the legal:read permission to inspect this legal page."
        requiredPermissions={["legal:read"]}
      />
    );
  }

  if (isEditing && detailQuery.isLoading) {
    return <EditorSkeleton />;
  }

  if (isEditing && (detailQuery.isError || !detailQuery.data)) {
    return (
      <div className="space-y-4">
        <Link
          href="/legal-pages"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Back to Legal Pages
        </Link>
        <ErrorState
          title="Unable to load legal page"
          message={
            detailQuery.error instanceof ApiError
              ? detailQuery.error.message
              : "Legal page not found or unavailable."
          }
          onRetry={() => detailQuery.refetch()}
        />
      </div>
    );
  }

  const pageData = isEditing ? (detailQuery.data ?? null) : null;

  return (
    <LegalPageEditorForm
      key={
        pageData
          ? `legal-edit-${pageData.id}-${pageData.updatedAt ?? ""}`
          : "legal-create"
      }
      mode={mode}
      initialPage={pageData}
      canUpdate={canUpdate}
      canPublish={canPublish}
      canDelete={canDelete}
    />
  );
}
