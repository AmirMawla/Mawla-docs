export const MAX_IMPORT_FILE_BYTES = 2 * 1024 * 1024; // 2MB

export interface ParsedDocumentFile {
  title: string;
  content: string;
  extension: ".txt" | ".md";
}

export interface IFileParser {
  supports(filename: string): boolean;
  parse(filename: string, rawText: string): Promise<ParsedDocumentFile>;
}

export function formatFilenameAsTitle(filename: string): string {
  const base = filename.replace(/\.(md|txt)$/i, "").trim();
  if (!base) return "Untitled Document";
  return base.replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim();
}
