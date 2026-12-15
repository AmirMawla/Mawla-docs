import type { IContentSanitizer } from "@/domain/services/content-sanitizer.interface";
import {
  formatFilenameAsTitle,
  type IFileParser,
  type ParsedDocumentFile,
} from "@/services/parsers/file-parser.interface";

export class HtmlFileParser implements IFileParser {
  constructor(private readonly sanitizer: IContentSanitizer) {}

  supports(filename: string): boolean {
    const lower = filename.toLowerCase();
    return lower.endsWith(".html") || lower.endsWith(".htm");
  }

  async parse(filename: string, rawText: string): Promise<ParsedDocumentFile> {
    const fallbackTitle = formatFilenameAsTitle(filename);
    const h1Match = rawText.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    const titleMatch = rawText.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const bodyMatch = rawText.match(/<body[^>]*>([\s\S]*?)<\/body>/i);

    const stripTags = (val: string) =>
      val.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

    const title =
      (h1Match?.[1] && stripTags(h1Match[1])) ||
      (titleMatch?.[1] && stripTags(titleMatch[1])) ||
      fallbackTitle;

    const cleanHtml = this.sanitizer.sanitize(bodyMatch?.[1] ?? rawText);

    return {
      title: title.slice(0, 120) || "Untitled Document",
      content: cleanHtml,
      extension: ".html",
    };
  }
}
