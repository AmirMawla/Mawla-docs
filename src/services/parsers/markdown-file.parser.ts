import { marked } from "marked";
import type { IContentSanitizer } from "@/domain/services/content-sanitizer.interface";
import {
  formatFilenameAsTitle,
  type IFileParser,
  type ParsedDocumentFile,
} from "@/services/parsers/file-parser.interface";

function extractMarkdownH1(markdown: string): string | null {
  const match = markdown.match(/^\s*#\s+(.+)$/m);
  if (!match) return null;
  const heading = match[1].replace(/\s+#*\s*$/, "").trim();
  return heading || null;
}

export class MarkdownFileParser implements IFileParser {
  constructor(private readonly sanitizer: IContentSanitizer) {}

  supports(filename: string): boolean {
    const lower = filename.toLowerCase();
    return lower.endsWith(".md") || lower.endsWith(".markdown");
  }

  async parse(filename: string, rawText: string): Promise<ParsedDocumentFile> {
    const title = extractMarkdownH1(rawText) ?? formatFilenameAsTitle(filename);
    const rendered = await marked.parse(rawText, {
      gfm: true,
      breaks: true,
    });
    const content = this.sanitizer.sanitize(rendered);
    return { title, content, extension: ".md" };
  }
}
