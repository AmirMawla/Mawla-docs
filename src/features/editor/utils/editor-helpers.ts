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
