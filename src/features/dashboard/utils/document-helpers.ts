import type { DocumentListItemDTO } from "@/domain/types";

export {
  formatExactDate,
  formatRelativeTime,
  getInitials,
} from "@/lib/format/date";

export type DocumentSortOption = "updatedAt" | "title" | "createdAt";

function toDate(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value);
}

export function filterDocuments(
  docs: DocumentListItemDTO[],
  query: string
): DocumentListItemDTO[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return docs;

  return docs.filter(
    (doc) =>
      doc.title.toLowerCase().includes(normalized) ||
      doc.excerpt.toLowerCase().includes(normalized) ||
      (doc.tags ?? []).some((tag) => tag.toLowerCase().includes(normalized))
  );
}

export function sortDocuments(
  docs: DocumentListItemDTO[],
  sortBy: DocumentSortOption
): DocumentListItemDTO[] {
  const copy = [...docs];
  switch (sortBy) {
    case "title":
      return copy.sort((a, b) =>
        a.title.localeCompare(b.title, undefined, { sensitivity: "base" })
      );
    case "createdAt":
      return copy.sort(
        (a, b) =>
          toDate(b.createdAt).getTime() - toDate(a.createdAt).getTime()
      );
    case "updatedAt":
    default:
      return copy.sort(
        (a, b) =>
          toDate(b.updatedAt).getTime() - toDate(a.updatedAt).getTime()
      );
  }
}
