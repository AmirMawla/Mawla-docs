export interface TextStats {
  words: number;
  characters: number;
}

export function countWordsAndChars(text: string): TextStats {
  const normalized = text.replace(/\u00a0/g, " ");
  const characters = normalized.length;
  const trimmed = normalized.trim();
  if (!trimmed) {
    return { words: 0, characters: 0 };
  }
  const words = trimmed.split(/\s+/).filter(Boolean).length;
  return { words, characters };
}

export function formatReadingTime(words: number): string {
  if (words <= 0) return "0 min read";
  if (words < 200) return "< 1 min read";
  const minutes = Math.ceil(words / 200);
  return `${minutes} min read`;
}

export function validateDocumentTitle(
  rawTitle: string
): { valid: true; title: string } | { valid: false; error: string } {
  const trimmed = rawTitle.trim();
  if (!trimmed) {
    return { valid: false, error: "Title cannot be empty." };
  }
  if (trimmed.length > 120) {
    return { valid: false, error: "Title must be 120 characters or fewer." };
  }
  return { valid: true, title: trimmed };
}
