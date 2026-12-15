export const MAX_IMPORT_FILE_BYTES = 5 * 1024 * 1024; // 5MB

export interface ParsedDocumentFile {
  title: string;
  content: string;
  extension: ".txt" | ".md" | ".html" | ".docx";
}

export interface IFileParser {
  supports(filename: string): boolean;
  parse(
    filename: string,
    rawText: string,
    buffer?: Buffer
  ): Promise<ParsedDocumentFile>;
}

export function formatFilenameAsTitle(filename: string): string {
  const base = filename
    .replace(/\.(md|markdown|txt|html|htm|docx)$/i, "")
    .trim();
  if (!base) return "Untitled Document";
  return base.replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim();
}
