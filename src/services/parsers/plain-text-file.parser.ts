import {
  formatFilenameAsTitle,
  type IFileParser,
  type ParsedDocumentFile,
} from "@/services/parsers/file-parser.interface";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export class PlainTextFileParser implements IFileParser {
  supports(filename: string): boolean {
    return filename.toLowerCase().endsWith(".txt");
  }

  async parse(filename: string, rawText: string): Promise<ParsedDocumentFile> {
    const title = formatFilenameAsTitle(filename);
    const normalized = rawText.replace(/\r\n/g, "\n").trim();

    if (!normalized) {
      return { title, content: "<p></p>", extension: ".txt" };
    }

    const content = normalized
      .split(/\n{2,}/)
      .map((paragraph) => {
        const lines = paragraph.split("\n").map(escapeHtml).join("<br />");
        return `<p>${lines}</p>`;
      })
      .join("\n");

    return { title, content, extension: ".txt" };
  }
}
