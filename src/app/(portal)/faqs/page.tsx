import type { Metadata } from "next";
import { FaqsManager } from "@/components/faqs/faqs-manager";

export const metadata: Metadata = {
  title: "FAQs",
  description:
    "Organize customer questions by category, format rich-text answers, reorder items, and manage publish status.",
};

export default function FaqsPage() {
  return <FaqsManager />;
}
