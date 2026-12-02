import { z } from "zod";
import { extractPlainTextFromHtml } from "@/lib/rich-text";
import type {
  CreateFaqInput,
  FaqDetail,
  FaqSortBy,
  FaqSortOrder,
  FaqStatus,
  UpdateFaqInput,
} from "@/types/faq";

export const MAX_FAQ_QUESTION_LENGTH = 300;
export const MAX_FAQ_CATEGORY_LENGTH = 100;
export const MAX_FAQ_ANSWER_LENGTH = 50000;
export const RECOMMENDED_MAX_FAQ_JSON_BYTES = 45000;
export const MIN_PUBLISHED_FAQ_ANSWER_LENGTH = 10;

export const FAQ_STATUS_OPTIONS: readonly FaqStatus[] = ["published", "draft"];

export const FAQ_STATUS_LABELS: Record<FaqStatus, string> = {
  draft: "Draft",
  published: "Published",
};

export type FaqSortPresetKey =
  | "order_asc"
  | "updated_desc"
  | "category_asc"
  | "question_asc"
  | "published_desc"
  | "status_asc";

export const FAQ_SORT_PRESETS: Record<
  FaqSortPresetKey,
  { label: string; sortBy: FaqSortBy; sortOrder: FaqSortOrder }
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
  category_asc: {
    label: "Category (A–Z)",
    sortBy: "category",
    sortOrder: "asc",
  },
  question_asc: {
    label: "Question (A–Z)",
    sortBy: "question",
    sortOrder: "asc",
  },
  published_desc: {
    label: "Recently published",
    sortBy: "publishedAt",
    sortOrder: "desc",
  },
  status_asc: {
    label: "Status",
    sortBy: "status",
    sortOrder: "asc",
  },
};

export const faqFormSchema = z
  .object({
    category: z
      .string()
      .trim()
      .max(
        MAX_FAQ_CATEGORY_LENGTH,
        `Category must not exceed ${MAX_FAQ_CATEGORY_LENGTH} characters.`
      ),
    question: z
      .string()
      .trim()
      .min(1, "Question is required.")
      .max(
        MAX_FAQ_QUESTION_LENGTH,
        `Question must not exceed ${MAX_FAQ_QUESTION_LENGTH} characters.`
      ),
    answer: z
      .string()
      .max(
        MAX_FAQ_ANSWER_LENGTH,
        `Answer must not exceed ${MAX_FAQ_ANSWER_LENGTH.toLocaleString("en-IN")} characters.`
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
  })
  .superRefine((data, ctx) => {
    if (data.status === "published") {
      const plain = extractPlainTextFromHtml(data.answer);
      if (plain.length < MIN_PUBLISHED_FAQ_ANSWER_LENGTH) {
        ctx.addIssue({
          code: "custom",
          path: ["answer"],
          message: `Published FAQs must contain at least ${MIN_PUBLISHED_FAQ_ANSWER_LENGTH} characters of readable answer text.`,
        });
      }
    }
  });

export type FaqFormValues = z.infer<typeof faqFormSchema>;

export function getFaqFormDefaults(faq: FaqDetail | null): FaqFormValues {
  if (!faq) {
    return {
      category: "",
      question: "",
      answer: "",
      status: "draft",
      sortOrder: "0",
    };
  }

  return {
    category: faq.category ?? "",
    question: faq.question,
    answer: faq.answer ?? "",
    status: faq.status,
    sortOrder: String(faq.sortOrder ?? 0),
  };
}

export function buildCreateFaqPayload(values: FaqFormValues): CreateFaqInput {
  const sortOrderNum =
    values.sortOrder.trim() === "" ? 0 : Number(values.sortOrder.trim());
  const normalizedCategory = values.category.trim() || null;

  return {
    category: normalizedCategory,
    question: values.question.trim(),
    answer: values.answer,
    status: values.status,
    sortOrder: sortOrderNum,
  };
}

export function buildUpdateFaqPayload(
  values: FaqFormValues,
  initial: FaqDetail
): UpdateFaqInput | null {
  const payload: UpdateFaqInput = {};

  const nextCategory = values.category.trim() || null;
  if (nextCategory !== (initial.category ?? null)) {
    payload.category = nextCategory;
  }

  const nextQuestion = values.question.trim();
  if (nextQuestion !== initial.question) {
    payload.question = nextQuestion;
  }

  if (values.answer !== (initial.answer ?? "")) {
    payload.answer = values.answer;
  }

  if (values.status !== initial.status) {
    payload.status = values.status;
  }

  const nextSortOrder =
    values.sortOrder.trim() === "" ? 0 : Number(values.sortOrder.trim());
  if (nextSortOrder !== initial.sortOrder) {
    payload.sortOrder = nextSortOrder;
  }

  return Object.keys(payload).length > 0 ? payload : null;
}
