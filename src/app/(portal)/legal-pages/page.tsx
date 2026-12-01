import type { Metadata } from "next";
import { LegalPagesManager } from "@/components/legal-pages/legal-pages-manager";

export const metadata: Metadata = {
  title: "Legal Pages",
  description:
    "Create, format, preview, reorder, and publish storefront legal and compliance documents.",
};

export default function LegalPagesPage() {
  return <LegalPagesManager />;
}
