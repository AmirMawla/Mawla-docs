import sanitizeHtml from "sanitize-html";
import type { IContentSanitizer } from "@/domain/services/content-sanitizer.interface";

const ALLOWED_TIPTAP_TAGS = [
  "p",
  "h1",
  "h2",
  "h3",
  "strong",
  "em",
  "u",
  "ul",
  "ol",
  "li",
  "blockquote",
  "hr",
  "br",
  "code",
  "pre",
];

export class SanitizeHtmlContentSanitizer implements IContentSanitizer {
  sanitize(html: string): string {
    const cleaned = sanitizeHtml(html, {
      allowedTags: ALLOWED_TIPTAP_TAGS,
      allowedAttributes: {},
      disallowedTagsMode: "discard",
    }).trim();

    return cleaned || "<p></p>";
  }
}
