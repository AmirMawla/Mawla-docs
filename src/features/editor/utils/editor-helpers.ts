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

const HEX_SHORT_RE = /^#?([0-9a-fA-F]{3})$/;
const HEX_FULL_RE = /^#?([0-9a-fA-F]{6})$/;
const RGB_RE = /^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/i;

export function normalizeColorInput(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const fullMatch = trimmed.match(HEX_FULL_RE);
  if (fullMatch) {
    return `#${fullMatch[1].toLowerCase()}`;
  }

  const shortMatch = trimmed.match(HEX_SHORT_RE);
  if (shortMatch) {
    const [r, g, b] = shortMatch[1].toLowerCase().split("");
    return `#${r}${r}${g}${g}${b}${b}`;
  }

  const rgbMatch = trimmed.match(RGB_RE);
  if (rgbMatch) {
    const nums = [rgbMatch[1], rgbMatch[2], rgbMatch[3]].map((v) =>
      Math.max(0, Math.min(255, Number.parseInt(v, 10)))
    );
    const hex = nums.map((n) => n.toString(16).padStart(2, "0")).join("");
    return `#${hex}`;
  }

  return null;
}
