import { z } from "zod";
import type {
  CreateLegalPageInput,
  LegalPageDetail,
  LegalPageSortBy,
  LegalPageSortOrder,
  LegalPageStatus,
  UpdateLegalPageInput,
} from "@/types/legal-page";

export const MAX_LEGAL_CONTENT_LENGTH = 200000;
export const RECOMMENDED_MAX_JSON_BYTES = 95000;
export const MIN_PUBLISHED_PLAIN_TEXT_LENGTH = 20;

export const LEGAL_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const LEGAL_PAGE_STATUS_OPTIONS: readonly LegalPageStatus[] = [
  "published",
  "draft",
];

export const LEGAL_PAGE_STATUS_LABELS: Record<LegalPageStatus, string> = {
  draft: "Draft",
  published: "Published",
};

export type LegalPageSortPresetKey =
  | "order_asc"
  | "updated_desc"
  | "title_asc"
  | "published_desc"
  | "status_asc";

export const LEGAL_PAGE_SORT_PRESETS: Record<
  LegalPageSortPresetKey,
  { label: string; sortBy: LegalPageSortBy; sortOrder: LegalPageSortOrder }
> = {
  order_asc: {
    label: "Display order",
    sortBy: "sortOrder",
    sortOrder: "asc",
  },
  updated_desc: {
    label: "Recently updated",
    sortBy: "updatedAt",
    sortOrder: "desc",
  },
  published_desc: {
    label: "Recently published",
    sortBy: "publishedAt",
    sortOrder: "desc",
  },
  title_asc: {
    label: "Title (A–Z)",
    sortBy: "title",
    sortOrder: "asc",
  },
  status_asc: {
    label: "Status",
    sortBy: "status",
    sortOrder: "asc",
  },
};

export function validateSafeLegalHref(rawHref: string): string | null {
  const trimmed = rawHref.trim();
  if (!trimmed || /[\x00-\x1F\x7F]/.test(trimmed)) {
    return null;
  }

  if (
    (trimmed.startsWith("/") && !trimmed.startsWith("//")) ||
    trimmed.startsWith("#")
  ) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (["http:", "https:", "mailto:", "tel:"].includes(parsed.protocol)) {
      return trimmed;
    }
  } catch {
    return null;
  }

  return null;
}

export function extractPlainTextFromHtml(html: string): string {
  if (!html) return "";
  const withBreaks = html
    .replace(/<\s*br\s*\/?>/gi, " ")
    .replace(/<\/\s*(p|h[1-6]|li|blockquote|pre|tr|th|td)\s*>/gi, " ");
  const stripped = withBreaks.replace(/<[^>]+>/g, "");
  return stripped
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function countWordsFromPlainText(plainText: string): number {
  if (!plainText) return 0;
  return plainText.split(/\s+/).filter(Boolean).length;
}

export const legalPageFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Page title is required.")
      .max(160, "Title must not exceed 160 characters."),
    slug: z
      .string()
      .trim()
      .max(150, "Slug must not exceed 150 characters.")
      .refine(
        (val) =>
          val === "" || LEGAL_SLUG_REGEX.test(val.toLowerCase()),
        "Slug must contain only lowercase letters, numbers, and single hyphens."
      ),
    summary: z
      .string()
      .trim()
      .max(320, "Summary must not exceed 320 characters."),
    content: z
      .string()
      .max(
        MAX_LEGAL_CONTENT_LENGTH,
        `Content must not exceed ${MAX_LEGAL_CONTENT_LENGTH.toLocaleString("en-IN")} characters.`
      ),
    status: z.enum(["draft", "published"]),
    sortOrder: z
      .string()
      .trim()
      .refine(
        (val) => {
          if (val === "") return true;
          const parsed = Number(val);
          return (
            Number.isInteger(parsed) && parsed >= -10000 && parsed <= 100000
          );
        },
        "Sort order must be an integer between -10000 and 100000."
      ),
    seoTitle: z
      .string()
      .trim()
      .max(160, "SEO title must not exceed 160 characters."),
    seoDescription: z
      .string()
      .trim()
      .max(320, "SEO description must not exceed 320 characters."),
  })
  .superRefine((data, ctx) => {
    if (data.status === "published") {
      const plain = extractPlainTextFromHtml(data.content);
      if (plain.length < MIN_PUBLISHED_PLAIN_TEXT_LENGTH) {
        ctx.addIssue({
          code: "custom",
          path: ["content"],
          message: `Published legal pages must contain at least ${MIN_PUBLISHED_PLAIN_TEXT_LENGTH} characters of readable content.`,
        });
      }
    }
  });

export type LegalPageFormValues = z.infer<typeof legalPageFormSchema>;

export function getLegalPageFormDefaults(
  page: LegalPageDetail | null
): LegalPageFormValues {
  if (!page) {
    return {
      title: "",
      slug: "",
      summary: "",
      content: "",
      status: "draft",
      sortOrder: "0",
      seoTitle: "",
      seoDescription: "",
    };
  }

  return {
    title: page.title,
    slug: page.slug,
    summary: page.summary ?? "",
    content: page.content ?? "",
    status: page.status,
    sortOrder: String(page.sortOrder ?? 0),
    seoTitle: page.seoTitle ?? "",
    seoDescription: page.seoDescription ?? "",
  };
}

export function buildCreateLegalPagePayload(
  values: LegalPageFormValues
): CreateLegalPageInput {
  const sortOrderNum =
    values.sortOrder.trim() === "" ? 0 : Number(values.sortOrder.trim());
  const normalizedSlug = values.slug.trim().toLowerCase();

  return {
    title: values.title.trim(),
    slug: normalizedSlug || undefined,
    summary: values.summary.trim() || null,
    content: values.content,
    status: values.status,
    sortOrder: sortOrderNum,
    seoTitle: values.seoTitle.trim() || null,
    seoDescription: values.seoDescription.trim() || null,
  };
}

export function buildUpdateLegalPagePayload(
  values: LegalPageFormValues,
  initial: LegalPageDetail
): UpdateLegalPageInput | null {
  const payload: UpdateLegalPageInput = {};

  const nextTitle = values.title.trim();
  if (nextTitle !== initial.title) {
    payload.title = nextTitle;
  }

  const nextSlug = values.slug.trim().toLowerCase();
  if (nextSlug && nextSlug !== initial.slug) {
    payload.slug = nextSlug;
  }

  const nextSummary = values.summary.trim() || null;
  if (nextSummary !== (initial.summary ?? null)) {
    payload.summary = nextSummary;
  }

  if (values.content !== (initial.content ?? "")) {
    payload.content = values.content;
  }

  if (values.status !== initial.status) {
    payload.status = values.status;
  }

  const nextSortOrder =
    values.sortOrder.trim() === "" ? 0 : Number(values.sortOrder.trim());
  if (nextSortOrder !== initial.sortOrder) {
    payload.sortOrder = nextSortOrder;
  }

  const nextSeoTitle = values.seoTitle.trim() || null;
  if (nextSeoTitle !== (initial.seoTitle ?? null)) {
    payload.seoTitle = nextSeoTitle;
  }

  const nextSeoDescription = values.seoDescription.trim() || null;
  if (nextSeoDescription !== (initial.seoDescription ?? null)) {
    payload.seoDescription = nextSeoDescription;
  }

  return Object.keys(payload).length > 0 ? payload : null;
}
