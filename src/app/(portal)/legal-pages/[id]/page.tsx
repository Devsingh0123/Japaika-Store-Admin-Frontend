import type { Metadata } from "next";
import { LegalPageEditor } from "@/components/legal-pages/legal-page-editor";

export const metadata: Metadata = {
  title: "Edit Legal Page",
  description:
    "Edit legal page content, URL slug, SEO metadata, and publish status.",
};

export default async function LegalPageDetailRoute({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <LegalPageEditor mode="edit" pageId={id} />;
}
