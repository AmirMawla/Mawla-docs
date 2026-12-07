import { marked } from "marked";
import {
  formatFilenameAsTitle,
  type IFileParser,
  type ParsedDocumentFile,
} from "@/services/parsers/file-parser.interface";

function sanitizeHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, "")
    .replace(/\son\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");
}

function extractMarkdownH1(markdown: string): string | null {
  const match = markdown.match(/^\s*#\s+(.+)$/m);
  if (!match) return null;
  const heading = match[1].replace(/\s+#*\s*$/, "").trim();
  return heading || null;
}

export class MarkdownFileParser implements IFileParser {
  supports(filename: string): boolean {
    return filename.toLowerCase().endsWith(".md");
  }

  async parse(filename: string, rawText: string): Promise<ParsedDocumentFile> {
    const title = extractMarkdownH1(rawText) ?? formatFilenameAsTitle(filename);
    const rendered = await marked.parse(rawText, {
      gfm: true,
      breaks: true,
    });
    const content = sanitizeHtml(rendered).trim() || "<p></p>";
    return { title, content, extension: ".md" };
  }
}
