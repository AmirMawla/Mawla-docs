import type { Metadata } from "next";
import { EditorScreen } from "@/features/editor";

export const metadata: Metadata = {
  title: "Document",
};

interface DocumentPageProps {
  params: Promise<{ id: string }>;
}

export default async function DocumentPage({ params }: DocumentPageProps) {
  const { id } = await params;
  return <EditorScreen documentId={id} />;
}
