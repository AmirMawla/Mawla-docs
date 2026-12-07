import { marked } from "marked";
import { HttpError } from "@/lib/errors";

export const MAX_IMPORT_FILE_BYTES = 2 * 1024 * 1024; // 2MB

export interface ParsedDocumentFile {
  title: string;
  content: string;
  extension: ".txt" | ".md";
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, "")
    .replace(/\son\w+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");
}

function formatFilenameAsTitle(filename: string): string {
  const base = filename.replace(/\.(md|txt)$/i, "").trim();
  if (!base) return "Untitled Document";
  return base
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractMarkdownH1(markdown: string): string | null {
  const match = markdown.match(/^\s*#\s+(.+)$/m);
  if (!match) return null;
  const heading = match[1].replace(/\s+#*\s*$/, "").trim();
  return heading || null;
}

function convertPlainTextToHtml(text: string): string {
  const normalized = text.replace(/\r\n/g, "\n").trim();
  if (!normalized) {
    return "<p></p>";
  }

  const paragraphs = normalized.split(/\n{2,}/);
  return paragraphs
    .map((paragraph) => {
      const escapedLines = paragraph
        .split("\n")
        .map((line) => escapeHtml(line))
        .join("<br />");
      return `<p>${escapedLines}</p>`;
    })
    .join("\n");
}

export async function parseImportedFile(
  filename: string,
  size: number,
  rawText: string
): Promise<ParsedDocumentFile> {
  const lower = filename.toLowerCase();
  const isMd = lower.endsWith(".md");
  const isTxt = lower.endsWith(".txt");

  if (!isMd && !isTxt) {
    throw new HttpError(
      400,
      "Unsupported file type. Only .txt and .md files are supported."
    );
  }

  if (size > MAX_IMPORT_FILE_BYTES) {
    throw new HttpError(400, "File exceeds maximum allowed size of 2MB.");
  }

  if (isMd) {
    const h1Title = extractMarkdownH1(rawText);
    const title = h1Title ?? formatFilenameAsTitle(filename);
    const rendered = await marked.parse(rawText, {
      gfm: true,
      breaks: true,
    });
    const content = sanitizeHtml(rendered).trim() || "<p></p>";
    return { title, content, extension: ".md" };
  }

  const title = formatFilenameAsTitle(filename);
  const content = convertPlainTextToHtml(rawText);
  return { title, content, extension: ".txt" };
}
