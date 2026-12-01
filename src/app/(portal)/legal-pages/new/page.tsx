import type { Metadata } from "next";
import { LegalPageEditor } from "@/components/legal-pages/legal-page-editor";

export const metadata: Metadata = {
  title: "New Legal Page",
  description:
    "Author and format a new storefront legal or policy page using the rich-text editor.",
};

export default function NewLegalPageRoute() {
  return <LegalPageEditor mode="create" />;
}
